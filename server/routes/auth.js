
const express = require('express');
const router = express.Router();
const { pool } = require('../postgres');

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

// Register a Reader or submit a Librarian application
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role = 'reader', institution } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        error: 'Name, email and password are required.'
      });
    }

    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      typeof role !== 'string'
    ) {
      return res.status(400).json({ error: 'Invalid input.' });
    }

    if (!['reader', 'librarian'].includes(role)) {
      return res.status(400).json({
        error: 'Choose either Reader or Librarian.'
      });
    }

    if (name.trim().length < 2 || name.trim().length > 80) {
      return res.status(400).json({
        error: 'Name must contain 2-80 characters.'
      });
    }

    if (
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return res.status(400).json({
        error: 'Enter a valid email address.'
      });
    }

    if (password.length < 10 || password.length > 128) {
      return res.status(400).json({
        error: 'Password must contain 10-128 characters.'
      });
    }

    let normalizedInstitution = null;

    if (role === 'librarian') {
      if (
        typeof institution !== 'string' ||
        institution.trim().length < 2 ||
        institution.trim().length > 150
      ) {
        return res.status(400).json({
          error: 'Enter a valid institution name.'
        });
      }

      normalizedInstitution = institution.trim();
    }

    const normalizedEmail = email.trim().toLowerCase();

    const passwordHash = await hashPassword(password);

    const result = await pool.query(
      `INSERT INTO users
       (name, email, role, institution, credits, password_hash, account_status)
       VALUES ($1, $2, $3, $4, 10, $5, $6)
       RETURNING id, name, email, role, institution, credits, avatar, account_status`,
      [
        name.trim(),
        normalizedEmail,
        role,
        normalizedInstitution,
        passwordHash,
        role === 'librarian' ? 'pending' : 'active'
      ]
    );

    const user = result.rows[0];

    // Librarian applications must be approved before login.
    if (role === 'librarian') {
      return res.status(202).json({
        message: 'Your librarian application has been submitted. You can sign in after System Admin approval.'
      });
    }

    // Readers can sign in immediately.
    await createSession(user.id, res);

    return res.status(201).json({
      user: publicUser(user)
    });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        error: 'An account with this email already exists.'
      });
    }

    console.error('Registration error:', error);
    return res.status(500).json({
      error: 'Could not create account.'
    });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({
        error: 'Email and password are required.'
      });
    }

    const result = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      [email.trim().toLowerCase()]
    );

    const user = result.rows[0];

    if (!user || !(await verifyPassword(password, user.password_hash))) {
      return res.status(401).json({
        error: 'Invalid email or password.'
      });
    }

    if (user.account_status === 'pending') {
      return res.status(403).json({
        error: 'Your librarian application is awaiting System Admin approval.'
      });
    }

    if (user.account_status === 'frozen') {
      return res.status(403).json({
        error: 'Your account has been frozen. Please contact the administrator.'
      });
    }

    await createSession(user.id, res);

    res.json({ user: publicUser(user) });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      error: 'Could not sign in.'
    });
  }
});

// Get current authenticated user
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// Logout and revoke the current session
router.post('/logout', async (req, res) => {
  try {
    const token = getCookie(req, 'library_session');

    if (token) {
      await pool.query(
        'DELETE FROM auth_sessions WHERE token_hash = $1',
        [hashToken(token)]
      );
    }

    clearSessionCookie(res);
    res.json({ message: 'Signed out successfully.' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Could not sign out.' });
  }
});

module.exports = router;
