const fs = require('fs');
const path = require('path');
function readSql(name) {
  const file = path.join(__dirname, '../../sql', name);
  if (!fs.existsSync(file)) throw new Error('Local SQL file missing: ' + name + '. See docs/local-development.md');
  return fs.readFileSync(file, 'utf8').split(String.fromCharCode(10)).filter(line => !['BEGIN;', 'COMMIT;'].includes(line.trim())).join(String.fromCharCode(10));
}
module.exports = { readSql };
