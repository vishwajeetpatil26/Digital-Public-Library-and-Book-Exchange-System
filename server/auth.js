
const crypto = require('crypto');
const { promisify } = require('util');
const { pool } = require('./postgres');

const scrypt = promisify(crypto.scrypt);
const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000;

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = await scrypt(password, salt, 64);
  return `${salt}:${derivedKey.toString('hex')}`;
}

async function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;

  const [salt, key] = storedHash.split(':');
  const storedKey = Buffer.from(key, 'hex');
  const derivedKey = await scrypt(password, salt, 64);

  return storedKey.length === derivedKey.length &&
    crypto.timingSafeEqual(storedKey, derivedKey);
}

function getCookie(req, name) {
  const cookies = (req.headers.cookie || '').split(';');

  for (const cookie of cookies) {
    const separator = cookie.indexOf('=');
    if (separator < 0) continue;

    const key = cookie.slice(0, separator).trim();
    const value = cookie.slice(separator + 1).trim();

    if (key === name) return decodeURIComponent(value);
  }

  return null;
}

function setSessionCookie(res, token) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';

  res.setHeader(
    'Set-Cookie',
    `library_session=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_DURATION / 1000}${secure}`
  );
}

function clearSessionCookie(res) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';

  res.setHeader(
    'Set-Cookie',
    `library_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`
  );
}

async function createSession(userId, res) {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + SESSION_DURATION);

  await pool.query(
    `INSERT INTO auth_sessions (user_id, token_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [userId, tokenHash, expiresAt]
  );

  setSessionCookie(res, token);
}

async function requireAuth(req, res, next) {
  try {
    const token = getCookie(req, 'library_session');

    if (!token) {
      return res.status(401).json({ error: 'Please sign in.' });
    }

    const result = await pool.query(
      `SELECT u.id, u.name, u.email, u.role, u.institution,
              u.credits, u.avatar, u.account_status,
              s.id AS session_id
       FROM auth_sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = $1
         AND s.expires_at > CURRENT_TIMESTAMP`,
      [hashToken(token)]
    );

    const session = result.rows[0];

    if (!session) {
      clearSessionCookie(res);
      return res.status(401).json({
        error: 'Session expired. Please sign in again.'
      });
    }

    if (session.account_status === 'frozen') {
      await pool.query(
        'DELETE FROM auth_sessions WHERE user_id = $1',
        [session.id]
      );

      clearSessionCookie(res);
      return res.status(403).json({
        error: 'Your account has been frozen. Please contact the administrator.'
      });
    }

    delete session.account_status;
    delete session.session_id;

    req.user = session;
    next();
  } catch (error) {
    console.error('Authentication error:', error);
    return res.status(500).json({
      error: 'Authentication failed.'
    });
  }
}

module.exports = {
  hashPassword,
  verifyPassword,
  createSession,
  requireAuth,
  getCookie,
  hashToken,
  clearSessionCookie
};
