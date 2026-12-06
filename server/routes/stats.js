
const express = require('express');
const router = express.Router();
const { db } = require('../database');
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
router.get('/', (req, res) => {
  try {
    const totalBooks = db.prepare(
      'SELECT COUNT(*) as count FROM books'
    ).get().count;

    const availableBooks = db.prepare(
      "SELECT COUNT(*) as count FROM books WHERE status = 'available'"
    ).get().count;

    const activeBorrows = db.prepare(
      "SELECT COUNT(*) as count FROM borrow_records WHERE status = 'active'"
    ).get().count;

    const completedExchanges = db.prepare(
      "SELECT COUNT(*) as count FROM exchanges WHERE status = 'completed'"
    ).get().count;

    const totalDonations = db.prepare(
      'SELECT COALESCE(SUM(quantity), 0) as total_copies FROM donations'
    ).get();

    const totalUsers = db.prepare(
      'SELECT COUNT(*) as count FROM users'
    ).get().count;

    const booksCirculated =
      totalBooks + activeBorrows + (completedExchanges * 2);

    res.json({
      totalBooks,
      availableBooks,
      activeBorrows,
      completedExchanges,
      totalDonations: totalDonations.total_copies,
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
router.get('/users', requireAuth, requireAdmin, (req, res) => {
  try {
    const users = db.prepare(`
      SELECT
        id, name, email, role, institution, credits, avatar,
        account_status
      FROM users
      ORDER BY id ASC
    `).all();

    res.json(users);
  } catch (err) {
    console.error('Error fetching users:', err);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// GET /api/stats/users/:id
// A user can view their own profile; System Admin can view any profile.
router.get('/users/:id', requireAuth, (req, res) => {
  try {
    const userId = Number(req.params.id);

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return res.status(400).json({ error: 'Invalid user ID.' });
    }

    if (req.user.role !== 'admin' && req.user.id !== userId) {
      return res.status(403).json({
        error: 'You cannot access another user profile.'
      });
    }

    const user = db.prepare(`
      SELECT
        id, name, email, role, institution, credits, avatar
      FROM users
      WHERE id = ?
    `).get(userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (err) {
    console.error('Error fetching user:', err);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// PATCH /api/stats/users/:id/status - Admin freeze/unfreeze
router.patch('/users/:id/status', requireAuth, requireAdmin, (req, res) => {
  try {
    const userId = Number(req.params.id);
    const { account_status } = req.body;

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return res.status(400).json({ error: 'Invalid user ID.' });
    }

    if (!['active', 'frozen'].includes(account_status)) {
      return res.status(400).json({
        error: 'Status must be active or frozen.'
      });
    }

    const targetUser = db.prepare(
      'SELECT id, role FROM users WHERE id = ?'
    ).get(userId);

    if (!targetUser) {
      return res.status(404).json({ error: 'User not found.' });
    }

    // Prevent an admin from freezing their own account.
    if (userId === req.user.id) {
      return res.status(400).json({
        error: 'You cannot change your own account status.'
      });
    }

    // Do not allow this endpoint to freeze another System Admin.
    if (targetUser.role === 'admin') {
      return res.status(403).json({
        error: 'System Admin accounts cannot be frozen here.'
      });
    }

    db.prepare(
      'UPDATE users SET account_status = ? WHERE id = ?'
    ).run(account_status, userId);

    // Revoke all existing sessions when freezing.
    if (account_status === 'frozen') {
      db.prepare(
        'DELETE FROM auth_sessions WHERE user_id = ?'
      ).run(userId);
    }

    res.json({
      message: account_status === 'frozen'
        ? 'Account frozen successfully.'
        : 'Account unfrozen successfully.',
      userId,
      account_status
    });
  } catch (err) {
    console.error('Account status update error:', err);
    res.status(500).json({
      error: 'Failed to update account status.'
    });
  }
});


module.exports = router;
