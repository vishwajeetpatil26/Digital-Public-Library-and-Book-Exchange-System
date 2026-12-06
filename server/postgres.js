
const { Pool } = require('pg');

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is missing. Configure it in Render Environment.');
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err);
});

async function testConnection() {
  const result = await pool.query('SELECT NOW() AS current_time');
  console.log('Connected to Neon PostgreSQL:', result.rows[0].current_time);
}

module.exports = {
  pool,
  testConnection
};
