
const express = require('express');
const router = express.Router();
const { pool } = require('../postgres');

// GET /api/donations - list all donations
router.get('/', async (req, res) => {
  try {
    const { school_id, donor_id } = req.query;

    let query = `
      SELECT d.*,
             donor.name AS donor_name,
             donor.email AS donor_email,
             school.name AS school_name,
             school.institution
      FROM donations d
      JOIN users donor ON d.donor_id = donor.id
      JOIN users school ON d.school_id = school.id
      WHERE 1=1
    `;

    const params = [];

    if (school_id) {
      params.push(school_id);
      query += ` AND d.school_id = $${params.length}`;
    }

    if (donor_id) {
      params.push(donor_id);
      query += ` AND d.donor_id = $${params.length}`;
    }

    query += ' ORDER BY d.created_at DESC';

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching donations:', err);
    res.status(500).json({ error: 'Failed to fetch donations' });
  }
});

// POST /api/donations - pledge a donation
router.post('/', async (req, res) => {
  try {
    const {
      donor_id,
      school_id,
      book_title,
      author,
      genre,
      quantity = 1,
      condition = 'Good'
    } = req.body;

    if (!donor_id || !school_id || !book_title || !author) {
      return res.status(400).json({
        error: 'Donor, School, Title, and Author are required'
      });
    }

    if (!Number.isInteger(Number(quantity)) || Number(quantity) < 1) {
      return res.status(400).json({
        error: 'Quantity must be a positive whole number'
      });
    }

    const result = await pool.query(
      `INSERT INTO donations
       (donor_id, school_id, book_title, author, genre,
        quantity, condition, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'pledged')
       RETURNING id`,
      [
        donor_id,
        school_id,
        book_title,
        author,
        genre || 'General',
        Number(quantity),
        condition
      ]
    );

    res.status(201).json({
      message: 'Donation pledged successfully! Thank you for supporting community education.',
      donation_id: result.rows[0].id
    });
  } catch (err) {
    console.error('Error creating donation:', err);
    res.status(500).json({
      error: 'Failed to pledge donation'
    });
  }
});

// POST /api/donations/:id/status - update donation status
router.post('/:id/status', async (req, res) => {
  const client = await pool.connect();

  try {
    const { status } = req.body;

    if (!['received', 'verified'].includes(status)) {
      return res.status(400).json({
        error: 'Status must be received or verified'
      });
    }

    await client.query('BEGIN');

    const result = await client.query(
      'SELECT * FROM donations WHERE id = $1 FOR UPDATE',
      [req.params.id]
    );

    const donation = result.rows[0];

    if (!donation) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        error: 'Donation not found'
      });
    }

    if (donation.status === 'verified') {
      await client.query('ROLLBACK');
      return res.status(400).json({
        error: 'This donation has already been verified'
      });
    }

    if (donation.status !== 'pledged' && donation.status !== 'received') {
      await client.query('ROLLBACK');
      return res.status(400).json({
        error: 'This donation cannot be updated from its current status'
      });
    }

    if (status === 'received' && donation.status === 'received') {
      await client.query('ROLLBACK');
      return res.status(400).json({
        error: 'This donation has already been marked as received'
      });
    }

    await client.query(
      'UPDATE donations SET status = $1 WHERE id = $2',
      [status, req.params.id]
    );

    if (status === 'verified') {
      const coverUrl =
        'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=300';

      await client.query(
        `INSERT INTO books
         (title, author, genre, condition, type, status,
          owner_id, school_id, cover_url, description, location)
         VALUES ($1, $2, $3, $4, 'library_borrow', 'available',
                 $5, $6, $7, $8, $9)`,
        [
          donation.book_title,
          donation.author,
          donation.genre,
          donation.condition,
          donation.school_id,
          donation.school_id,
          coverUrl,
          'Donated generously by a community patron.',
          'School Main Library - Community Shelf'
        ]
      );

      await client.query(
        'UPDATE users SET credits = credits + 20 WHERE id = $1',
        [donation.donor_id]
      );
    }

    await client.query('COMMIT');

    res.json({
      message: `Donation marked as ${status}!`,
      donation_id: req.params.id
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error updating donation status:', err);
    res.status(500).json({
      error: 'Failed to update donation'
    });
  } finally {
    client.release();
  }
});

// GET /api/donations/wishlists/all - school wishlists
router.get('/wishlists/all', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT w.*, u.name AS school_name, u.institution
      FROM wishlists w
      JOIN users u ON w.school_id = u.id
      ORDER BY
        CASE w.urgency
          WHEN 'high' THEN 1
          WHEN 'medium' THEN 2
          ELSE 3
        END,
        w.id DESC
    `);

    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching wishlists:', err);
    res.status(500).json({
      error: 'Failed to fetch wishlists'
    });
  }
});

// POST /api/donations/wishlists/add - add school wishlist
router.post('/wishlists/add', async (req, res) => {
  try {
    const {
      school_id,
      book_title,
      author,
      genre,
      grade_level,
      urgency = 'medium',
      target_copies = 5
    } = req.body;

    if (!school_id || !book_title) {
      return res.status(400).json({
        error: 'School ID and Book Title are required'
      });
    }

    if (
      !Number.isInteger(Number(target_copies)) ||
      Number(target_copies) < 1
    ) {
      return res.status(400).json({
        error: 'Target copies must be a positive whole number'
      });
    }

    if (!['low', 'medium', 'high'].includes(urgency)) {
      return res.status(400).json({
        error: 'Urgency must be low, medium, or high'
      });
    }

    const result = await pool.query(
      `INSERT INTO wishlists
       (school_id, book_title, author, genre, grade_level,
        urgency, target_copies, received_copies)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 0)
       RETURNING id`,
      [
        school_id,
        book_title,
        author || 'Various',
        genre || 'General',
        grade_level || 'All Grades',
        urgency,
        Number(target_copies)
      ]
    );

    res.status(201).json({
      message: 'Wishlist item created successfully',
      id: result.rows[0].id
    });
  } catch (err) {
    console.error('Error adding wishlist item:', err);
    res.status(500).json({
      error: 'Failed to create wishlist item'
    });
  }
});

module.exports = router;
