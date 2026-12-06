
const express = require('express');
const router = express.Router();
const { pool } = require('../postgres');

// GET /api/exchanges - get exchange proposals
router.get('/', async (req, res) => {
  try {
    const { user_id } = req.query;

    let query = `
      SELECT e.*,
             req_user.name AS requester_name,
             rec_user.name AS receiver_name,
             b_req.title AS requested_book_title,
             b_req.author AS requested_book_author,
             b_req.cover_url AS requested_book_cover,
             b_off.title AS offered_book_title,
             b_off.author AS offered_book_author,
             b_off.cover_url AS offered_book_cover
      FROM exchanges e
      JOIN users req_user ON e.requester_id = req_user.id
      JOIN users rec_user ON e.receiver_id = rec_user.id
      JOIN books b_req ON e.requested_book_id = b_req.id
      JOIN books b_off ON e.offered_book_id = b_off.id
    `;

    const params = [];

    if (user_id) {
      params.push(user_id);
      query += ` WHERE e.requester_id = $1 OR e.receiver_id = $1`;
    }

    query += ' ORDER BY e.created_at DESC';

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching exchanges:', err);
    res.status(500).json({ error: 'Failed to fetch exchanges' });
  }
});

// POST /api/exchanges - propose a book swap
router.post('/', async (req, res) => {
  try {
    const {
      requester_id,
      requested_book_id,
      offered_book_id
    } = req.body;

    if (!requester_id || !requested_book_id || !offered_book_id) {
      return res.status(400).json({
        error: 'Requester ID, Requested Book, and Offered Book are required'
      });
    }

    if (String(requested_book_id) === String(offered_book_id)) {
      return res.status(400).json({
        error: 'You cannot exchange a book for itself'
      });
    }

    const result = await pool.query(
      `SELECT * FROM books
       WHERE id = ANY($1::int[])
       ORDER BY id`,
      [[requested_book_id, offered_book_id]]
    );

    const requestedBook = result.rows.find(
      book => book.id == requested_book_id
    );

    const offeredBook = result.rows.find(
      book => book.id == offered_book_id
    );

    if (!requestedBook || !offeredBook) {
      return res.status(404).json({
        error: 'One or both books could not be found'
      });
    }

    if (offeredBook.owner_id != requester_id) {
      return res.status(403).json({
        error: 'You can only offer books that you own'
      });
    }

    if (requestedBook.owner_id == requester_id) {
      return res.status(400).json({
        error: 'You cannot request your own book for exchange'
      });
    }

    if (
      requestedBook.status !== 'available' ||
      offeredBook.status !== 'available'
    ) {
      return res.status(400).json({
        error: 'Both books must be available for exchange'
      });
    }

    const exchange = await pool.query(
      `INSERT INTO exchanges
       (requester_id, receiver_id, requested_book_id,
        offered_book_id, status)
       VALUES ($1, $2, $3, $4, 'pending')
       RETURNING id`,
      [
        requester_id,
        requestedBook.owner_id,
        requested_book_id,
        offered_book_id
      ]
    );

    res.status(201).json({
      message: 'Book exchange proposal submitted successfully!',
      exchange_id: exchange.rows[0].id
    });
  } catch (err) {
    console.error('Error creating exchange proposal:', err);
    res.status(500).json({
      error: 'Failed to create exchange proposal'
    });
  }
});

// POST /api/exchanges/:id/respond - accept or reject proposal
router.post('/:id/respond', async (req, res) => {
  const client = await pool.connect();

  try {
    const { status } = req.body;

    if (!['accepted', 'rejected'].includes(status)) {
      return res.status(400).json({
        error: 'Status must be accepted or rejected'
      });
    }

    await client.query('BEGIN');

    const result = await client.query(
      'SELECT * FROM exchanges WHERE id = $1 FOR UPDATE',
      [req.params.id]
    );

    const exchange = result.rows[0];

    if (!exchange) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Exchange not found' });
    }

    if (exchange.status !== 'pending') {
      await client.query('ROLLBACK');
      return res.status(400).json({
        error: 'This exchange proposal has already been processed'
      });
    }

    if (status === 'accepted') {
      const books = await client.query(
        `SELECT id, status FROM books
         WHERE id = ANY($1::int[])
         ORDER BY id
         FOR UPDATE`,
        [[exchange.requested_book_id, exchange.offered_book_id]]
      );

      if (
        books.rows.length !== 2 ||
        books.rows.some(book => book.status !== 'available')
      ) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          error: 'Both books must still be available'
        });
      }

      await client.query(
        "UPDATE books SET status = 'reserved' WHERE id = ANY($1::int[])",
        [[exchange.requested_book_id, exchange.offered_book_id]]
      );
    }

    await client.query(
      'UPDATE exchanges SET status = $1 WHERE id = $2',
      [status, req.params.id]
    );

    await client.query('COMMIT');

    res.json({
      message: `Exchange proposal ${status}!`,
      exchange_id: req.params.id
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error updating exchange status:', err);
    res.status(500).json({
      error: 'Failed to update exchange proposal'
    });
  } finally {
    client.release();
  }
});

// POST /api/exchanges/:id/complete - finalize book swap
router.post('/:id/complete', async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const result = await client.query(
      'SELECT * FROM exchanges WHERE id = $1 FOR UPDATE',
      [req.params.id]
    );

    const exchange = result.rows[0];

    if (!exchange) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        error: 'Exchange not found'
      });
    }

    if (exchange.status !== 'accepted') {
      await client.query('ROLLBACK');
      return res.status(400).json({
        error: 'Only accepted exchanges can be completed'
      });
    }

    const books = await client.query(
      `SELECT * FROM books
       WHERE id = ANY($1::int[])
       ORDER BY id
       FOR UPDATE`,
      [[exchange.requested_book_id, exchange.offered_book_id]]
    );

    if (
      books.rows.length !== 2 ||
      books.rows.some(book => book.status !== 'reserved')
    ) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        error: 'Both books must be reserved for this exchange'
      });
    }

    const requestedBook = books.rows.find(
      book => book.id === exchange.requested_book_id
    );

    const offeredBook = books.rows.find(
      book => book.id === exchange.offered_book_id
    );

    if (
      requestedBook.owner_id !== exchange.receiver_id ||
      offeredBook.owner_id !== exchange.requester_id
    ) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        error: 'Book ownership has changed. Exchange cannot be completed.'
      });
    }

    // Transfer ownership.
    await client.query(
      `UPDATE books
       SET owner_id = $1, status = 'available'
       WHERE id = $2`,
      [exchange.requester_id, exchange.requested_book_id]
    );

    await client.query(
      `UPDATE books
       SET owner_id = $1, status = 'available'
       WHERE id = $2`,
      [exchange.receiver_id, exchange.offered_book_id]
    );

    // Mark exchange completed.
    await client.query(
      "UPDATE exchanges SET status = 'completed' WHERE id = $1",
      [req.params.id]
    );

    // Award 5 credits to each participant.
    await client.query(
      'UPDATE users SET credits = credits + 5 WHERE id = ANY($1::int[])',
      [[exchange.requester_id, exchange.receiver_id]]
    );

    await client.query('COMMIT');

    res.json({
      message: 'Exchange successfully completed! Ownership swapped and 5 credits awarded to both users.'
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error completing exchange:', err);
    res.status(500).json({
      error: 'Failed to complete exchange'
    });
  } finally {
    client.release();
  }
});

module.exports = router;
