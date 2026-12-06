
const express = require('express');
const router = express.Router();
const { db } = require('../database');
const {
  hashPassword,
  verifyPassword,
  createSession,
  requireAuth,
  getCookie,
  hashToken,
  clearSessionCookie
} = require('../auth');

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    institution: user.institution,
    credits: user.credits,
    avatar: user.avatar
  };
}

// Register a new reader account
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required.' });
    }

    if (typeof name !== 'string' || typeof email !== 'string' ||
        typeof password !== 'string') {
      return res.status(400).json({ error: 'Invalid input.' });
    }

    if (name.trim().length < 2 || name.trim().length > 80) {
      return res.status(400).json({ error: 'Name must contain 2–80 characters.' });
    }

    if (email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ error: 'Enter a valid email address.' });
    }

    if (password.length < 10 || password.length > 128) {
      return res.status(400).json({ error: 'Password must contain 10–128 characters.' });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail)) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await hashPassword(password);

    const result = db.prepare(`
      INSERT INTO users (name, email, role, credits, password_hash)
      VALUES (?, ?, 'reader', 10, ?)
    `).run(name.trim(), normalizedEmail, passwordHash);

    createSession(Number(result.lastInsertRowid), res);

    const user = db.prepare(`
      SELECT id, name, email, role, institution, credits, avatar
      FROM users WHERE id = ?
    `).get(Number(result.lastInsertRowid));

    res.status(201).json({ user });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    console.error('Registration error:', error);
    res.status(500).json({ error: 'Could not create account.' });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = db.prepare(`
      SELECT * FROM users WHERE email = ?
    `).get(email.trim().toLowerCase());

    if (!user || !(await verifyPassword(password, user.password_hash))) {
       return res.status(401).json({ error: 'Invalid email or password.' });
    }

    if (user.account_status === 'frozen') {
       return res.status(403).json({
          error: 'Your account has been frozen. Please contact the administrator.'
       });
    }

    createSession(user.id, res);
    res.json({ user: publicUser(user) });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Could not sign in.' });
  }
});

// Get current authenticated user
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// Logout and revoke the current session
router.post('/logout', (req, res) => {
  const token = getCookie(req, 'library_session');

  if (token) {
    db.prepare('DELETE FROM auth_sessions WHERE token_hash = ?')
      .run(hashToken(token));
  }

  clearSessionCookie(res);
  res.json({ message: 'Signed out successfully.' });
});

module.exports = router;
