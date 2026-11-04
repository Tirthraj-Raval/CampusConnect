const { Pool } = require('pg');
require('../config/environment');
const mode = process.env.DATABASE_SSL || 'require';
if (!['disable', 'require', 'verify-full'].includes(mode)) throw new Error('Invalid DATABASE_SSL');
const pool = new Pool({ connectionString: process.env.DATABASE_URL,
  ssl: mode === 'disable' ? false : { rejectUnauthorized: mode === 'verify-full' },
  connectionTimeoutMillis: 10000, family: 4 });
pool.on('error', () => console.error('[database] idle connection error'));
module.exports = pool;
