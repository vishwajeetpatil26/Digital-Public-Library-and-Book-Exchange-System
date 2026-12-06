
const { DatabaseSync } = require('node:sqlite');
const { Pool } = require('pg');
const path = require('path');

const sqlite = new DatabaseSync(
  path.join(__dirname, 'library.db')
);

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is missing.');
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

const tables = [
  'users',
  'books',
  'borrow_records',
  'exchanges',
  'donations',
  'wishlists',
  'auth_sessions'
];

async function migrate() {
  const client = await pool.connect();

  try {
    // Refuse to overwrite existing Neon data.
    for (const table of tables) {
      const result = await client.query(
        `SELECT COUNT(*)::int AS count FROM "${table}"`
      );

      if (result.rows[0].count !== 0) {
        throw new Error(
          `Neon table "${table}" is not empty. Migration stopped safely.`
        );
      }
    }

    await client.query('BEGIN');

    for (const table of tables) {
      const columns = sqlite
        .prepare(`PRAGMA table_info("${table}")`)
        .all()
        .map(column => column.name);

      const rows = sqlite
        .prepare(`SELECT * FROM "${table}"`)
        .all();

      if (rows.length === 0) {
        console.log(`${table}: 0 records`);
        continue;
      }

      const columnList = columns
        .map(column => `"${column}"`)
        .join(', ');

      const placeholders = columns
        .map((_, index) => `$${index + 1}`)
        .join(', ');

      const insertSQL =
        `INSERT INTO "${table}" (${columnList}) VALUES (${placeholders})`;

      for (const row of rows) {
        await client.query(
          insertSQL,
          columns.map(column => row[column])
        );
      }

      console.log(`${table}: ${rows.length} records copied`);
    }

    // Reset generated IDs so future inserts continue correctly.
    for (const table of tables) {
      await client.query(`
        SELECT setval(
          pg_get_serial_sequence('"${table}"', 'id'),
          COALESCE((SELECT MAX(id) FROM "${table}"), 1),
          EXISTS (SELECT 1 FROM "${table}")
        )
      `);
    }

    await client.query('COMMIT');
    console.log('\nMigration completed successfully.');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
    sqlite.close();
  }
}

migrate().catch(error => {
  console.error('Migration failed:', error.message);
  process.exitCode = 1;
});
