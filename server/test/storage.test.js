process.env.ENV_FILE = require('path').join(__dirname, 'no-env-file');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validKey } = require('../services/storage');
const { certificateUrl } = require('../services/storage/certificateUrls');
test('storage rejects traversal and malformed keys', () => {
  for (const key of ['../secret', 'certificates/../secret', '/absolute', 'certificates/a?x', 'a\\b']) {
    assert.throws(() => validKey(key));
  }
  assert.equal(validKey('certificates/test.pdf'), 'certificates/test.pdf');
});
test('certificate URLs retain legacy links and resolve private blob references', () => {
  process.env.BACKEND_URL = 'https://api.example.test/';
  assert.equal(certificateUrl('blob:certificates/test.pdf'), 'https://api.example.test/api/files/certificates/test.pdf');
  assert.equal(certificateUrl('/certificates/old.pdf'), '/certificates/old.pdf');
  assert.equal(certificateUrl('https://example.test/old.pdf'), 'https://example.test/old.pdf');
});
