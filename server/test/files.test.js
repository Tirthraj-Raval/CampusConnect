process.env.ENV_FILE = require('path').join(__dirname, 'no-env-file');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { Readable } = require('stream');
const pool = require('../utils/db');
const storage = require('../services/storage');
const router = require('../routes/files');
test('certificate downloads enforce owner access and stream PDFs', async () => {
  let actor, queried;
  const oldQuery = pool.query, oldDownload = storage.download;
  pool.query = async (sql, values) => { queried = { sql, values }; return { rowCount: values[1] === 'owner' ? 1 : 0 }; };
  storage.download = async () => ({ readableStreamBody: Readable.from(['%PDF-test']) });
  const app = express();
  app.use((req,res,next) => { req.user = actor; req.isAuthenticated = () => !!actor; next(); });
  app.use(router);
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const url = 'http://127.0.0.1:' + server.address().port + '/certificates/test.pdf';
  try {
    assert.equal((await fetch(url)).status, 401);
    actor = { id: 'other', type: 'student' };
    assert.equal((await fetch(url)).status, 404);
    actor = { id: 'owner', type: 'student' };
    const response = await fetch(url);
    assert.equal(response.status, 200);
    assert.equal(await response.text(), '%PDF-test');
    assert.match(queried.sql, /user_id = \$2/);
    assert.equal(queried.values[0], 'blob:certificates/test.pdf');
    actor = { id: 'owner', type: 'club' };
    assert.equal((await fetch(url)).status, 200);
    assert.match(queried.sql, /club_id = \$2/);
  } finally {
    pool.query = oldQuery; storage.download = oldDownload;
    await new Promise(resolve => server.close(resolve));
    await pool.end();
  }
});
