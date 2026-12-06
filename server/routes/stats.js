
const express = require('express');
const router = express.Router();
const { pool } = require('../postgres');
const { requireAuth } = require('../auth');

// Only System Admin can access platform-wide user management.
function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      error: 'System Admin access required.'
    });
  }

  next();
}

// GET /api/stats - public aggregate statistics
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM books) AS total_books,
        (SELECT COUNT(*) FROM books WHERE status = 'available') AS available_books,
        (SELECT COUNT(*) FROM borrow_records WHERE status = 'active') AS active_borrows,
        (SELECT COUNT(*) FROM exchanges WHERE status = 'completed') AS completed_exchanges,
        (SELECT COALESCE(SUM(quantity), 0) FROM donations) AS total_donations,
        (SELECT COUNT(*) FROM users) AS total_users
    `);

    const stats = result.rows[0];

    const totalBooks = Number(stats.total_books);
    const availableBooks = Number(stats.available_books);
    const activeBorrows = Number(stats.active_borrows);
    const completedExchanges = Number(stats.completed_exchanges);
    const totalDonations = Number(stats.total_donations);
    const totalUsers = Number(stats.total_users);

    const booksCirculated =
      totalBooks + activeBorrows + (completedExchanges * 2);

    res.json({
      totalBooks,
      availableBooks,
      activeBorrows,
      completedExchanges,
      totalDonations,
      totalUsers,
      booksCirculated,
      treesPreserved: (booksCirculated * 0.02).toFixed(1),
      carbonSavedKg: (booksCirculated * 1.5).toFixed(1)
    });
  } catch (err) {
    console.error('Error fetching stats:', err);
    res.status(500).json({
      error: 'Failed to fetch platform statistics'
    });
  }
});

// GET /api/stats/users - System Admin only
router.get('/users', requireAuth, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        id, name, email, role, institution, credits, avatar,
        account_status
      FROM users
      ORDER BY id ASC
    `);

    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching users:', err);
    res.status(500).json({
      error: 'Failed to fetch users'
    });
  }
});

// GET /api/stats/users/:id
// A user can view their own profile; System Admin can view any profile.
router.get('/users/:id', requireAuth, async (req, res) => {
  try {
    const userId = Number(req.params.id);

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return res.status(400).json({
        error: 'Invalid user ID.'
      });
    }

    if (req.user.role !== 'admin' && req.user.id !== userId) {
      return res.status(403).json({
        error: 'You cannot access another user profile.'
      });
    }

    const result = await pool.query(`
      SELECT
        id, name, email, role, institution, credits, avatar
      FROM users
      WHERE id = $1
    `, [userId]);

    const user = result.rows[0];

    if (!user) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    res.json(user);
  } catch (err) {
    console.error('Error fetching user:', err);
    res.status(500).json({
      error: 'Failed to fetch user'
    });
  }
});

// PATCH /api/stats/users/:id/status - Admin freeze/unfreeze
router.patch('/users/:id/status', requireAuth, requireAdmin, async (req, res) => {
  const client = await pool.connect();

  try {
    const userId = Number(req.params.id);
    const { account_status } = req.body;

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return res.status(400).json({
        error: 'Invalid user ID.'
      });
    }

    if (!['active', 'frozen'].includes(account_status)) {
      return res.status(400).json({
        error: 'Status must be active or frozen.'
      });
    }

    await client.query('BEGIN');

    const result = await client.query(
      'SELECT id, role FROM users WHERE id = $1 FOR UPDATE',
      [userId]
    );

    const targetUser = result.rows[0];

    if (!targetUser) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        error: 'User not found.'
      });
    }

    if (userId === req.user.id) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        error: 'You cannot change your own account status.'
      });
    }

    if (targetUser.role === 'admin') {
      await client.query('ROLLBACK');
      return res.status(403).json({
        error: 'System Admin accounts cannot be frozen here.'
      });
    }

    await client.query(
      'UPDATE users SET account_status = $1 WHERE id = $2',
      [account_status, userId]
    );

    if (account_status === 'frozen') {
      await client.query(
        'DELETE FROM auth_sessions WHERE user_id = $1',
        [userId]
      );
    }

    await client.query('COMMIT');

    res.json({
      message: account_status === 'frozen'
        ? 'Account frozen successfully.'
        : 'Account unfrozen successfully.',
      userId,
      account_status
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Account status update error:', err);
    res.status(500).json({
      error: 'Failed to update account status.'
    });
  } finally {
    client.release();
  }
});

module.exports = router;
