
const express = require('express');
const router = express.Router();
const { pool } = require('../postgres');

// GET /api/borrows - list borrow records
router.get('/', async (req, res) => {
  try {
    const { borrower_id, status } = req.query;

    let query = `
      SELECT br.*, b.title AS book_title,
             b.author AS book_author, b.cover_url, b.genre,
             u.name AS borrower_name, u.email AS borrower_email,
             owner.name AS owner_name, owner.institution
      FROM borrow_records br
      JOIN books b ON br.book_id = b.id
      JOIN users u ON br.borrower_id = u.id
      JOIN users owner ON b.owner_id = owner.id
      WHERE 1=1
    `;

    const params = [];

    if (borrower_id) {
      params.push(borrower_id);
      query += ` AND br.borrower_id = $${params.length}`;
    }

    if (status && status !== 'All') {
      params.push(status);
      query += ` AND br.status = $${params.length}`;
    }

    query += ' ORDER BY br.borrow_date DESC';

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching borrow records:', err);
    res.status(500).json({
      error: 'Failed to fetch borrow records'
    });
  }
});

// POST /api/borrows - request to borrow a book
router.post('/', async (req, res) => {
  const client = await pool.connect();

  try {
    const {
      book_id,
      borrower_id,
      duration_days = 14
    } = req.body;

    if (!book_id || !borrower_id) {
      return res.status(400).json({
        error: 'Book ID and Borrower ID are required'
      });
    }

    const duration = Number(duration_days);

    if (!Number.isInteger(duration) || duration < 1 || duration > 90) {
      return res.status(400).json({
        error: 'Borrow duration must be between 1 and 90 days.'
      });
    }

    await client.query('BEGIN');

    // Lock the book row to prevent simultaneous borrowing.
    const bookResult = await client.query(
      'SELECT * FROM books WHERE id = $1 FOR UPDATE',
      [book_id]
    );

    const book = bookResult.rows[0];

    if (!book) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Book not found' });
    }

    if (book.status !== 'available') {
      await client.query('ROLLBACK');
      return res.status(400).json({
        error: `Book is currently ${book.status}`
      });
    }

    // Confirm borrower exists.
    const borrowerResult = await client.query(
      'SELECT id FROM users WHERE id = $1',
      [borrower_id]
    );

    if (borrowerResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Borrower not found' });
    }

    const pickup_code =
      'OTP-' + Math.floor(1000 + Math.random() * 9000);

    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + duration);

    const result = await client.query(
      `INSERT INTO borrow_records
       (book_id, borrower_id, due_date, pickup_code, status)
       VALUES ($1, $2, $3, $4, 'active')
       RETURNING *`,
      [book_id, borrower_id, dueDate, pickup_code]
    );

    await client.query(
      "UPDATE books SET status = 'borrowed' WHERE id = $1",
      [book_id]
    );

    const record = await client.query(
      `SELECT br.*, b.title AS book_title,
              b.author AS book_author, b.cover_url
       FROM borrow_records br
       JOIN books b ON br.book_id = b.id
       WHERE br.id = $1`,
      [result.rows[0].id]
    );

    await client.query('COMMIT');

    res.status(201).json(record.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error creating borrow request:', err);
    res.status(500).json({
      error: 'Failed to create borrow request'
    });
  } finally {
    client.release();
  }
});

// POST /api/borrows/:id/return - mark book as returned
router.post('/:id/return', async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const result = await client.query(
      'SELECT * FROM borrow_records WHERE id = $1 FOR UPDATE',
      [req.params.id]
    );

    const record = result.rows[0];

    if (!record) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        error: 'Borrow record not found'
      });
    }

    if (record.status === 'returned') {
      await client.query('ROLLBACK');
      return res.status(400).json({
        error: 'Book has already been returned'
      });
    }

    await client.query(
      `UPDATE borrow_records
       SET status = 'returned', return_date = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [req.params.id]
    );

    await client.query(
      "UPDATE books SET status = 'available' WHERE id = $1",
      [record.book_id]
    );

    await client.query(
      'UPDATE users SET credits = credits + 2 WHERE id = $1',
      [record.borrower_id]
    );

    await client.query('COMMIT');

    res.json({
      message: 'Book successfully returned! 2 credits earned.',
      record_id: req.params.id
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error returning book:', err);
    res.status(500).json({
      error: 'Failed to process return'
    });
  } finally {
    client.release();
  }
});

module.exports = router;
