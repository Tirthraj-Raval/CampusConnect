const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
test('baseline creates referenced sequences before tables without editing source SQL', () => {
  const statements = [];
  require('../migrations/0000000000000_baseline').up({ sql: value => statements.push(value) });
  assert.ok(statements.length > 1);
  assert.match(statements[0], /^CREATE SEQUENCE public\./);
  const schema = statements.at(-1);
  for (const match of schema.matchAll(/nextval\('([a-z_]+)'::regclass\)/g)) {
    assert.ok(statements.includes('CREATE SEQUENCE public.' + match[1]));
  }
});
test('local migration command refuses a remote database before connecting', () => {
  const result = spawnSync(process.execPath, [path.join(__dirname, '../scripts/migrate-local.js')], {
    env: { ...process.env, LOCAL_DATABASE_URL: 'postgres://unused:unused@invalid.example/campusconnect_local' }, encoding: 'utf8', timeout: 5000,
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /restricted to a loopback/);
});
