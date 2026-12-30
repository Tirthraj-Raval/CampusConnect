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
module.exports = pool;
