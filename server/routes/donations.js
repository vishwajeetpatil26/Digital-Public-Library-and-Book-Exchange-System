const express = require('express');
const router = express.Router();
const { db } = require('../database');

// GET /api/donations - list all donations
router.get('/', (req, res) => {
  try {
    const { school_id, donor_id } = req.query;
    let query = `
      SELECT d.*,
             donor.name as donor_name, donor.email as donor_email,
             school.name as school_name, school.institution
      FROM donations d
      JOIN users donor ON d.donor_id = donor.id
      JOIN users school ON d.school_id = school.id
      WHERE 1=1
    `;
    const params = [];

    if (school_id) {
      query += ` AND d.school_id = ?`;
      params.push(school_id);
    }

    if (donor_id) {
      query += ` AND d.donor_id = ?`;
      params.push(donor_id);
    }

    query += ` ORDER BY d.created_at DESC`;
    const donations = db.prepare(query).all(...params);
    res.json(donations);
  } catch (err) {
    console.error('Error fetching donations:', err);
    res.status(500).json({ error: 'Failed to fetch donations' });
  }
});

// POST /api/donations - pledge a donation
router.post('/', (req, res) => {
  try {
    const { donor_id, school_id, book_title, author, genre, quantity = 1, condition = 'Good' } = req.body;

    if (!donor_id || !school_id || !book_title || !author) {
      return res.status(400).json({ error: 'Donor, School, Title, and Author are required' });
    }

    const result = db.prepare(`
      INSERT INTO donations (donor_id, school_id, book_title, author, genre, quantity, condition, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'pledged')
    `).run(donor_id, school_id, book_title, author, genre || 'General', quantity, condition);

    res.status(201).json({
      message: 'Donation pledged successfully! Thank you for supporting community education.',
      donation_id: result.lastInsertRowid
    });
  } catch (err) {
    console.error('Error creating donation:', err);
    res.status(500).json({ error: 'Failed to pledge donation' });
  }
});

// POST /api/donations/:id/status - update status (e.g., 'received' or 'verified')
router.post('/:id/status', (req, res) => {
  try {
    const { status } = req.body; // 'received' or 'verified'
    const donation = db.prepare('SELECT * FROM donations WHERE id = ?').get(req.params.id);

    if (!donation) {
      return res.status(404).json({ error: 'Donation not found' });
    }

    db.prepare('UPDATE donations SET status = ? WHERE id = ?').run(status, req.params.id);

    // If verified by librarian, automatically add into active school catalog and reward 20 credits!
    if (status === 'verified') {
      const coverUrl = `https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=300`;
      db.prepare(`
        INSERT INTO books (title, author, genre, condition, type, status, owner_id, school_id, cover_url, description, location)
        VALUES (?, ?, ?, ?, 'library_borrow', 'available', ?, ?, ?, ?, ?)
      `).run(
        donation.book_title,
        donation.author,
        donation.genre,
        donation.condition,
        donation.school_id,
        donation.school_id,
        coverUrl,
        `Donated generously by a community patron.`,
        'School Main Library - Community Shelf'
      );

      // Award 20 points
      db.prepare('UPDATE users SET credits = credits + 20 WHERE id = ?').run(donation.donor_id);
    }

    res.json({ message: `Donation marked as ${status}!`, donation_id: req.params.id });
  } catch (err) {
    console.error('Error updating donation status:', err);
    res.status(500).json({ error: 'Failed to update donation' });
  }
});

// GET /api/donations/wishlists - school wishlists
router.get('/wishlists/all', (req, res) => {
  try {
    const wishlists = db.prepare(`
      SELECT w.*, u.name as school_name, u.institution
      FROM wishlists w
      JOIN users u ON w.school_id = u.id
      ORDER BY 
        CASE w.urgency 
          WHEN 'high' THEN 1 
          WHEN 'medium' THEN 2 
          ELSE 3 
        END, w.id DESC
    `).all();
    res.json(wishlists);
  } catch (err) {
    console.error('Error fetching wishlists:', err);
    res.status(500).json({ error: 'Failed to fetch wishlists' });
  }
});

// POST /api/donations/wishlists - add school wishlist
router.post('/wishlists/add', (req, res) => {
  try {
    const { school_id, book_title, author, genre, grade_level, urgency = 'medium', target_copies = 5 } = req.body;
    if (!school_id || !book_title) {
      return res.status(400).json({ error: 'School ID and Book Title are required' });
    }

    const result = db.prepare(`
      INSERT INTO wishlists (school_id, book_title, author, genre, grade_level, urgency, target_copies, received_copies)
      VALUES (?, ?, ?, ?, ?, ?, ?, 0)
    `).run(school_id, book_title, author || 'Various', genre || 'General', grade_level || 'All Grades', urgency, target_copies);

    res.status(201).json({ message: 'Wishlist item created successfully', id: result.lastInsertRowid });
  } catch (err) {
    console.error('Error adding wishlist item:', err);
    res.status(500).json({ error: 'Failed to create wishlist item' });
  }
});

module.exports = router;

