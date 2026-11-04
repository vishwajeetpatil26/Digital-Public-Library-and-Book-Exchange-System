const express = require('express');
const router = express.Router();
const { db } = require('../database');

// GET /api/exchanges - get exchange proposals for a user
router.get('/', (req, res) => {
  try {
    const { user_id } = req.query;
    let query = `
      SELECT e.*,
             req_user.name as requester_name,
             rec_user.name as receiver_name,
             b_req.title as requested_book_title, b_req.author as requested_book_author, b_req.cover_url as requested_book_cover,
             b_off.title as offered_book_title, b_off.author as offered_book_author, b_off.cover_url as offered_book_cover
      FROM exchanges e
      JOIN users req_user ON e.requester_id = req_user.id
      JOIN users rec_user ON e.receiver_id = rec_user.id
      JOIN books b_req ON e.requested_book_id = b_req.id
      JOIN books b_off ON e.offered_book_id = b_off.id
    `;
    const params = [];

    if (user_id) {
      query += ` WHERE e.requester_id = ? OR e.receiver_id = ?`;
      params.push(user_id, user_id);
    }

    query += ` ORDER BY e.created_at DESC`;

    const exchanges = db.prepare(query).all(...params);
    res.json(exchanges);
  } catch (err) {
    console.error('Error fetching exchanges:', err);
    res.status(500).json({ error: 'Failed to fetch exchanges' });
  }
});

// POST /api/exchanges - propose a P2P swap
router.post('/', (req, res) => {
  try {
    const { requester_id, requested_book_id, offered_book_id } = req.body;

    if (!requester_id || !requested_book_id || !offered_book_id) {
      return res.status(400).json({ error: 'Requester ID, Requested Book, and Offered Book are required' });
    }

    const requestedBook = db.prepare('SELECT * FROM books WHERE id = ?').get(requested_book_id);
    const offeredBook = db.prepare('SELECT * FROM books WHERE id = ?').get(offered_book_id);

    if (!requestedBook || !offeredBook) {
      return res.status(404).json({ error: 'One or both books could not be found' });
    }

    if (offeredBook.owner_id != requester_id) {
      return res.status(403).json({ error: 'You can only offer books that you own' });
    }

    if (requestedBook.owner_id == requester_id) {
      return res.status(400).json({ error: 'You cannot request your own book for exchange' });
    }

    const result = db.prepare(`
      INSERT INTO exchanges (requester_id, receiver_id, requested_book_id, offered_book_id, status)
      VALUES (?, ?, ?, ?, 'pending')
    `).run(requester_id, requestedBook.owner_id, requested_book_id, offered_book_id);

    res.status(201).json({
      message: 'Book exchange proposal submitted successfully!',
      exchange_id: result.lastInsertRowid
    });
  } catch (err) {
    console.error('Error creating exchange proposal:', err);
    res.status(500).json({ error: 'Failed to create exchange proposal' });
  }
});

// POST /api/exchanges/:id/respond - accept or reject proposal
router.post('/:id/respond', (req, res) => {
  try {
    const { status } = req.body; // 'accepted' or 'rejected'
    if (!['accepted', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Status must be accepted or rejected' });
    }

    const exchange = db.prepare('SELECT * FROM exchanges WHERE id = ?').get(req.params.id);
    if (!exchange) {
      return res.status(404).json({ error: 'Exchange not found' });
    }

    db.prepare('UPDATE exchanges SET status = ? WHERE id = ?').run(status, req.params.id);

    // If accepted, reserve both books
    if (status === 'accepted') {
      db.prepare("UPDATE books SET status = 'reserved' WHERE id = ?").run(exchange.requested_book_id);
      db.prepare("UPDATE books SET status = 'reserved' WHERE id = ?").run(exchange.offered_book_id);
    }

    res.json({ message: `Exchange proposal ${status}!`, exchange_id: req.params.id });
  } catch (err) {
    console.error('Error updating exchange status:', err);
    res.status(500).json({ error: 'Failed to update exchange proposal' });
  }
});

// POST /api/exchanges/:id/complete - finalize physical swap and transfer ownership
router.post('/:id/complete', (req, res) => {
  try {
    const exchange = db.prepare('SELECT * FROM exchanges WHERE id = ?').get(req.params.id);
    if (!exchange) {
      return res.status(404).json({ error: 'Exchange not found' });
    }

    // Swap ownerships!
    db.prepare('UPDATE books SET owner_id = ?, status = ? WHERE id = ?')
      .run(exchange.requester_id, 'available', exchange.requested_book_id);
    db.prepare('UPDATE books SET owner_id = ?, status = ? WHERE id = ?')
      .run(exchange.receiver_id, 'available', exchange.offered_book_id);

    // Mark exchange completed
    db.prepare("UPDATE exchanges SET status = 'completed' WHERE id = ?").run(req.params.id);

    // Award +5 credits to each party for community participation
    db.prepare('UPDATE users SET credits = credits + 5 WHERE id = ?').run(exchange.requester_id);
    db.prepare('UPDATE users SET credits = credits + 5 WHERE id = ?').run(exchange.receiver_id);

    res.json({ message: 'Exchange successfully completed! Ownership swapped and 5 credits awarded to both users.' });
  } catch (err) {
    console.error('Error completing exchange:', err);
    res.status(500).json({ error: 'Failed to complete exchange' });
  }
});

module.exports = router;

