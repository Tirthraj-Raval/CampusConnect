const express = require('express');
const { pipeline } = require('stream/promises');
const storage = require('../services/storage');
const pool = require('../utils/db');
const images = require('../services/storage/images');
const router = express.Router();

// Profile photos and club logos. Public on purpose (they appear on club pages
// and next to names), restricted to the images/ prefix, and immutable because
// every upload gets a new random name.
router.get('/images/:folder/:name', async (req, res) => {
  const { folder, name } = req.params;
  if (!images.FOLDERS.includes(folder) || !images.NAME_PATTERN.test(name)) return res.sendStatus(404);
  try {
    const blob = await storage.download(`images/${folder}/${name}`);
    res.set('Content-Type', images.CONTENT_TYPES[name.split('.').pop()]);
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Cross-Origin-Resource-Policy', 'cross-origin');
    await pipeline(blob.readableStreamBody, res);
  } catch (err) {
    if (res.headersSent) return res.destroy();
    res.sendStatus(err.statusCode === 404 ? 404 : 503);
  }
});

router.get('/certificates/:name', async (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: 'Login required' });
  const name = req.params.name;
  if (!/^[a-zA-Z0-9_-]+\.pdf$/.test(name)) return res.sendStatus(400);
  const key = 'certificates/' + name;
  try {
    const user = req.user;
    const column = user.type === 'club' ? 'club_id' : 'user_id';
    const result = await pool.query('SELECT id FROM certificates WHERE certificate_url = $1 AND ' + column + ' = $2', ['blob:' + key, user.id]);
    if (!result.rowCount) return res.sendStatus(404);
    const blob = await storage.download(key);
    res.set('Content-Type', 'application/pdf');
    res.set('Content-Disposition', 'inline; filename="' + name + '"');
    res.set('Cache-Control', 'private, no-store');
    await pipeline(blob.readableStreamBody, res);
  } catch (err) {
    if (res.headersSent) return res.destroy();
    res.sendStatus(err.statusCode === 404 ? 404 : 503);
  }
});
module.exports = router;
