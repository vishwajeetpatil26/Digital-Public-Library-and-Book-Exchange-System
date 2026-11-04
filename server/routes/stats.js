const express = require('express');
const router = express.Router();
const { db } = require('../database');

// GET /api/stats - aggregate stats for dashboard and impact badges
router.get('/', (req, res) => {
  try {
    const totalBooks = db.prepare('SELECT COUNT(*) as count FROM books').get().count;
    const availableBooks = db.prepare("SELECT COUNT(*) as count FROM books WHERE status = 'available'").get().count;
    const activeBorrows = db.prepare("SELECT COUNT(*) as count FROM borrow_records WHERE status = 'active'").get().count;
    const completedExchanges = db.prepare("SELECT COUNT(*) as count FROM exchanges WHERE status = 'completed'").get().count;
    const totalDonations = db.prepare('SELECT COUNT(*) as count, COALESCE(SUM(quantity), 0) as total_copies FROM donations').get();
    const totalUsers = db.prepare('SELECT COUNT(*) as count FROM users').get().count;

    // Environmental & community impact calculations
    const booksCirculated = totalBooks + activeBorrows + (completedExchanges * 2);
    const treesPreserved = (booksCirculated * 0.02).toFixed(1); // approximate trees saved by sharing instead of printing new
    const carbonSavedKg = (booksCirculated * 1.5).toFixed(1); // approximate kg CO2 equivalent saved

    res.json({
      totalBooks,
      availableBooks,
      activeBorrows,
      completedExchanges,
      totalDonations: totalDonations.total_copies,
      totalUsers,
      booksCirculated,
      treesPreserved,
      carbonSavedKg
    });
  } catch (err) {
    console.error('Error fetching stats:', err);
    res.status(500).json({ error: 'Failed to fetch platform statistics' });
  }
});

// GET /api/users - list all users (for demo persona switching)
router.get('/users', (req, res) => {
  try {
    const users = db.prepare('SELECT * FROM users ORDER BY id ASC').all();
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// GET /api/users/:id - get single user info with current credits
router.get('/users/:id', (req, res) => {
  try {
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

module.exports = router;

