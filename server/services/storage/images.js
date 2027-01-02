// Profile photos and club logos in Blob storage.
// Files are checked by their first bytes (not the browser's claimed type), get
// a random name so the public URL can be cached forever, and are served by
// GET /api/files/images/:folder/:name (routes/files.js).
const crypto = require('crypto');
const multer = require('multer');
const storage = require('./index');

const MAX_BYTES = 2 * 1024 * 1024;
// events: UPI QR codes for paid events (shown to students, so public like logos).
const FOLDERS = ['users', 'clubs', 'events'];
const NAME_PATTERN = /^[a-zA-Z0-9-]+\.(jpg|png|webp)$/;
const CONTENT_TYPES = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 1 },
}).single('image');

/** Express middleware: parse one `image` field, answering 400/413 on bad input. */
function parseImage(req, res, next) {
  upload(req, res, (err) => {
    if (err?.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'Image must be 2 MB or smaller' });
    if (err) return res.status(400).json({ error: 'Could not read the uploaded image' });
    if (!req.file) return res.status(400).json({ error: 'Choose an image to upload' });
    next();
  });
}

function detectExtension(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpg';
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

function publicBase() {
  return (process.env.BACKEND_URL || 'http://localhost:5000').replace(/\/+$/, '');
}

/** Upload and return the public URL. Throws { status: 400 } for non-images. */
async function saveImage(folder, ownerId, buffer) {
  if (!FOLDERS.includes(folder)) throw new Error('Unknown image folder');
  const ext = detectExtension(buffer);
  if (!ext) {
    const err = new Error('Only JPG, PNG or WebP images are allowed');
    err.status = 400;
    throw err;
  }
  const name = `${ownerId}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
  await storage.uploadBuffer(`images/${folder}/${name}`, buffer, CONTENT_TYPES[ext]);
  return `${publicBase()}/api/files/images/${folder}/${name}`;
}

/** Blob key for a URL this server issued, or null for outside URLs (Google photos etc). */
function keyFromUrl(url) {
  const prefix = `${publicBase()}/api/files/images/`;
  if (typeof url !== 'string' || !url.startsWith(prefix)) return null;
  const [folder, name, ...rest] = url.slice(prefix.length).split('/');
  if (rest.length || !FOLDERS.includes(folder) || !NAME_PATTERN.test(name || '')) return null;
  return `images/${folder}/${name}`;
}

/** Best-effort delete of a previous image; never fails the request. */
async function removeImageByUrl(url) {
  const key = keyFromUrl(url);
  if (!key) return;
  try { await storage.remove(key); } catch (err) { console.error('Old image cleanup failed:', err.message); }
}

module.exports = { parseImage, saveImage, removeImageByUrl, keyFromUrl, FOLDERS, NAME_PATTERN, CONTENT_TYPES, MAX_BYTES };
