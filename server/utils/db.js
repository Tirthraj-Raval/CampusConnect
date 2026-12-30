const { Pool, types } = require('pg');
// Return DATE columns (events.event_date) as plain 'YYYY-MM-DD'. By default pg
// turns them into midnight in the server's time zone, which JSON sends as the
// previous day in UTC on an IST server, so every event edit moved the date back
// a day and the edit form's date field showed blank.
types.setTypeParser(types.builtins.DATE, (value) => value);
require('../config/environment');
const mode = process.env.DATABASE_SSL || 'require';
if (!['disable', 'require', 'verify-full'].includes(mode)) throw new Error('Invalid DATABASE_SSL');
const pool = new Pool({ connectionString: process.env.DATABASE_URL,
  ssl: mode === 'disable' ? false : { rejectUnauthorized: mode === 'verify-full' },
  connectionTimeoutMillis: 10000, family: 4 });
pool.on('error', () => console.error('[database] idle connection error'));

/**
 * Run fn(client) inside BEGIN/COMMIT on one connection, rolling back on any
 * error. Used where a write and its audit record must land together.
 */
pool.transaction = async function transaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
};

module.exports = pool;
