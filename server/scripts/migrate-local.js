// Explicitly local only. Production SQL is applied manually by the project owner.
const path = require('path');
process.env.ENV_FILE = path.join(__dirname, '../.env.local');
require('../config/environment');
async function main() {
  const value = process.env.LOCAL_DATABASE_URL;
  if (!value) throw new Error('LOCAL_DATABASE_URL is required');
  const url = new URL(value);
  if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) || url.pathname !== '/campusconnect_local') {
    throw new Error('Migrations restricted to a loopback campusconnect_local database');
  }
  const { runner } = await import('node-pg-migrate');
  await runner({ databaseUrl: { connectionString: value, ssl: false },
    dir: path.join(__dirname, '../migrations'), migrationsTable: 'pgmigrations',
    direction: 'up', singleTransaction: true, checkOrder: true });
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
