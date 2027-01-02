// Private uploads: payment screenshots and files attached to form answers.
// Unlike profile photos these are never public. They are stored under
// private/ with a random name and served only through
// GET /api/forms/responses/:id/files/:field, which checks that the caller is
// the student who sent it or the club it was sent to.
const crypto = require('crypto');
const multer = require('multer');
const storage = require('./index');

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_FILES = 6;
const CONTENT_TYPES = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', pdf: 'application/pdf' };
const KEY_PATTERN = /^private\/forms\/[a-f0-9-]{36}\.(jpg|png|webp|pdf)$/;

// Multipart form: a JSON `answers` field plus files named file_<fieldId> and
// `payment_screenshot`.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: MAX_FILES, fields: 5, fieldSize: 200 * 1024 },
}).any();

function parseUploads(req, res, next) {
  upload(req, res, (err) => {
    if (err?.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'Each file must be 5 MB or smaller' });
    if (err?.code === 'LIMIT_FILE_COUNT') return res.status(400).json({ error: 'Too many files' });
    if (err) return res.status(400).json({ error: 'Could not read the upload' });
    next();
  });
}

function detectExtension(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpg';
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  if (buffer.length >= 5 && buffer.toString('ascii', 0, 5) === '%PDF-') return 'pdf';
  return null;
}

/** Checks the bytes (not the claimed type). Throws a 400 for anything else. */
function checkFile(buffer, { imagesOnly = false } = {}) {
  const ext = detectExtension(buffer);
  if (!ext || (imagesOnly && ext === 'pdf')) {
    const err = new Error(imagesOnly ? 'The payment screenshot must be a JPG, PNG or WebP image' : 'Files must be JPG, PNG, WebP or PDF');
    err.status = 400;
    throw err;
  }
  return ext;
}

async function saveFile(buffer, ext) {
  const key = `private/forms/${crypto.randomUUID()}.${ext}`;
  await storage.uploadBuffer(key, buffer, CONTENT_TYPES[ext]);
  return key;
}

async function removeFiles(keys) {
  await Promise.all(keys.filter((k) => KEY_PATTERN.test(k || '')).map((k) => storage.remove(k).catch(() => {})));
}

function contentTypeFor(key) {
  return CONTENT_TYPES[String(key).split('.').pop()] || 'application/octet-stream';
}

module.exports = { parseUploads, checkFile, saveFile, removeFiles, contentTypeFor, KEY_PATTERN, MAX_BYTES };
