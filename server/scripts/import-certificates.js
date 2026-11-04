// Owner-run utility. Defaults to inventory; --apply copies files and updates URLs.
require('../config/environment');
const fs = require('fs/promises');
const path = require('path');
const { randomUUID } = require('crypto');
const pool = require('../utils/db');
const storage = require('../services/storage');
async function main() {
  const apply = process.argv.includes('--apply');
  const roots = [path.join(__dirname, '../../client/public/certificates'), path.join(__dirname, '../certificates')];
  const { rows } = await pool.query("SELECT id, certificate_url FROM certificates WHERE certificate_url LIKE '/certificates/%'");
  if (apply) await storage.initializeStorage();
  for (const row of rows) {
    const name = row.certificate_url.slice('/certificates/'.length);
    if (path.basename(name) !== name || !name.endsWith('.pdf')) { console.log(row.id, 'unsupported path'); continue; }
    let data;
    for (const root of roots) {
      try { data = await fs.readFile(path.join(root, name)); break; }
      catch (error) { if (error.code !== 'ENOENT') throw error; }
    }
    if (!data) { console.log(row.id, 'file missing; unchanged'); continue; }
    if (!apply) { console.log(row.id, 'ready to copy'); continue; }
    const key = 'certificates/' + randomUUID() + '.pdf';
    await storage.uploadBuffer(key, data, 'application/pdf');
    try {
      const result = await pool.query('UPDATE certificates SET certificate_url = $1 WHERE id = $2 AND certificate_url = $3', ['blob:' + key, row.id, row.certificate_url]);
      if (!result.rowCount) await storage.remove(key);
    } catch (error) { await storage.remove(key).catch(() => {}); throw error; }
    console.log(row.id, 'copied; original file retained');
  }
}
main().catch(() => { console.error('Certificate import failed; inspect configuration and retry.'); process.exitCode = 1; }).finally(() => pool.end());
