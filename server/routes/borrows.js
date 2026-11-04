const express = require('express');
const router = express.Router();
const { db } = require('../database');

// GET /api/borrows - list borrow records
router.get('/', (req, res) => {
  try {
    const { borrower_id, status } = req.query;
    let query = `
      SELECT br.*, b.title as book_title, b.author as book_author, b.cover_url, b.genre,
             u.name as borrower_name, u.email as borrower_email,
             owner.name as owner_name, owner.institution
      FROM borrow_records br
      JOIN books b ON br.book_id = b.id
      JOIN users u ON br.borrower_id = u.id
      JOIN users owner ON b.owner_id = owner.id
      WHERE 1=1
    `;
    const params = [];

    if (borrower_id) {
      query += ` AND br.borrower_id = ?`;
      params.push(borrower_id);
    }

    if (status && status !== 'All') {
      query += ` AND br.status = ?`;
      params.push(status);
    }

    query += ` ORDER BY br.borrow_date DESC`;
    const records = db.prepare(query).all(...params);
    res.json(records);
  } catch (err) {
    console.error('Error fetching borrow records:', err);
    res.status(500).json({ error: 'Failed to fetch borrow records' });
  }
});

// POST /api/borrows - request to borrow a book
router.post('/', (req, res) => {
  try {
    const { book_id, borrower_id, duration_days = 14 } = req.body;

    if (!book_id || !borrower_id) {
      return res.status(400).json({ error: 'Book ID and Borrower ID are required' });
    }

    // Check if book exists and is available
    const book = db.prepare('SELECT * FROM books WHERE id = ?').get(book_id);
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }
    if (book.status !== 'available') {
      return res.status(400).json({ error: `Book is currently ${book.status}` });
    }

    // Generate 6-digit pickup verification code
    const pickup_code = 'OTP-' + Math.floor(1000 + Math.random() * 9000);

    // Calculate due date
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + parseInt(duration_days));
    const dueDateString = dueDate.toISOString().slice(0, 19).replace('T', ' ');

    const result = db.prepare(`
      INSERT INTO borrow_records (book_id, borrower_id, due_date, pickup_code, status)
      VALUES (?, ?, ?, ?, 'active')
    `).run(book_id, borrower_id, dueDateString, pickup_code);

    // Mark book as borrowed
    db.prepare("UPDATE books SET status = 'borrowed' WHERE id = ?").run(book_id);

    const record = db.prepare(`
      SELECT br.*, b.title as book_title, b.author as book_author, b.cover_url
      FROM borrow_records br
      JOIN books b ON br.book_id = b.id
      WHERE br.id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json(record);
  } catch (err) {
    console.error('Error creating borrow request:', err);
    res.status(500).json({ error: 'Failed to create borrow request' });
  }
});

// POST /api/borrows/:id/return - mark book as returned
router.post('/:id/return', (req, res) => {
  try {
    const record = db.prepare('SELECT * FROM borrow_records WHERE id = ?').get(req.params.id);
    if (!record) {
      return res.status(404).json({ error: 'Borrow record not found' });
    }
    if (record.status === 'returned') {
      return res.status(400).json({ error: 'Book has already been returned' });
    }

    // Update record
    db.prepare(`
      UPDATE borrow_records 
      SET status = 'returned', return_date = datetime('now') 
      WHERE id = ?
    `).run(req.params.id);

    // Mark book back as available
    db.prepare("UPDATE books SET status = 'available' WHERE id = ?").run(record.book_id);

    // Reward borrower with 2 reading credits for return
    db.prepare('UPDATE users SET credits = credits + 2 WHERE id = ?').run(record.borrower_id);

    res.json({ message: 'Book successfully returned! 2 credits earned.', record_id: req.params.id });
  } catch (err) {
    console.error('Error returning book:', err);
    res.status(500).json({ error: 'Failed to process return' });
  }
});

module.exports = router;

