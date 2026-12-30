const express = require('express');
const router = express.Router();
const multer = require('multer');
const csv = require('csv-parser');
const pool = require('../utils/db');
const { Readable } = require('stream');
const crypto = require('crypto');
const sanitizeHtml = require('sanitize-html');
const checkSuperadminEmail = require('../middlewares/checkSuperAdminEmail');
const { isClubEmailForUniversity } = require('../utils/identity');
const { audit } = require('../services/audit');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

// 🔐 Utility: UUID v5 based on email (deterministic)
function generateUUIDFromGoogleId(email) {
  const namespace = '6ba7b810-9dad-11d1-80b4-00c04fd430c8'; // demo namespace
  const hash = crypto.createHash('sha1')
    .update(namespace + email)
    .digest('hex');

  return [
    hash.substring(0, 8),
    hash.substring(8, 12),
    '5' + hash.substring(13, 16),
    ((parseInt(hash.substring(16, 18), 16) & 0x3f | 0x80).toString(16) + hash.substring(18, 20)),
    hash.substring(20, 32)
  ].join('-');
}

// 🔗 Generate Gravatar-style profile picture
function getGravatar(email) {
  const hash = crypto.createHash('md5').update(email.trim().toLowerCase()).digest('hex');
  return `https://www.gravatar.com/avatar/${hash}?d=identicon`;
}

// ✅ 1. Create University
router.post('/', checkSuperadminEmail, async (req, res) => {
  const { name, domain, logo_url, description } = req.body;

  if (!name || !domain) {
    return res.status(400).json({ error: 'Name and domain are required' });
  }

  try {
    const result = await pool.transaction(async (client) => {
      const created = await client.query(`
        INSERT INTO universities (name, domain, logo_url, description)
        VALUES ($1, $2, $3, $4)
        RETURNING *
      `, [name, domain, logo_url, description]);
      await audit(req, {
        action: 'university.create', targetType: 'university', targetId: created.rows[0].id,
        universityId: created.rows[0].id, after: { name, domain },
      }, client);
      return created;
    });

    res.status(201).json({ message: 'University created', university: result.rows[0] });
  } catch (err) {
    console.error('Error creating university:', err);
    res.status(500).json({ error: 'Failed to create university' });
  }
});

// ✅ 2. Upload Students CSV
router.post('/:id/upload-students', checkSuperadminEmail, upload.single('csv'), async (req, res) => {
  const university_id = req.params.id;
  const filePath = req.file?.buffer;

  if (!filePath) return res.status(400).json({ error: 'CSV file missing' });

  const students = [];

  Readable.from([filePath])
    .pipe(csv())
    .on('error', () => { if (!res.headersSent) res.status(400).json({ error: 'Invalid CSV' }); })
    .on('data', (row) => students.push(row))
    .on('end', async () => {
      try {
        let inserted = 0;

        for (const student of students) {
          const name = student.name?.trim();
          const email = student.email?.trim().toLowerCase();

          if (!name || !email || !email.includes('@')) continue; // basic validation

          const uuid = generateUUIDFromGoogleId(email);
          const profile_pic = getGravatar(email);

          const result = await pool.query(`
            INSERT INTO users (id, name, email, profile_pic, role, university_id)
            VALUES ($1, $2, $3, $4, 'student', $5)
            ON CONFLICT (email) DO NOTHING
          `, [uuid, name, email, profile_pic, university_id]);

          // Existing emails are skipped, so count only real inserts.
          inserted += result.rowCount;
        }

        await audit(req, {
          action: 'university.students_import', targetType: 'university', targetId: university_id,
          universityId: Number(university_id) || null, after: { rows: students.length, inserted },
        });

        res.status(200).json({ message: `${inserted} students uploaded successfully` });
      } catch (err) {
        console.error('Error uploading students:', err);
        res.status(500).json({ error: 'Failed to upload students' });
      }
    });
});

// ✅ 3. Upload Clubs CSV with sanitization and club_email + about_html support
router.post('/:id/upload-clubs', checkSuperadminEmail, upload.single('csv'), async (req, res) => {
  const university_id = req.params.id;
  const filePath = req.file?.buffer;

  if (!filePath) return res.status(400).json({ error: 'CSV file missing' });

  const clubs = [];

  Readable.from([filePath])
    .pipe(csv())
    .on('error', () => { if (!res.headersSent) res.status(400).json({ error: 'Invalid CSV' }); })
    .on('data', (row) => {
      // Normalize all keys to lowercase for consistent access
      const normalized = {};
      for (const key in row) {
        normalized[key.trim().toLowerCase()] = row[key]?.trim();
      }
      clubs.push(normalized);
    })
    .on('end', async () => {
      try {
        let inserted = 0, skipped = 0;
        const rejected = [];

        for (const club of clubs) {
          const name = club.name;
          const description = club.description || null;
          const logo_url = club.logo_url || null;
          const secretary_email = club.secretary_email?.toLowerCase();
          const club_email = club.club_email?.toLowerCase() || null;
          let about_html = club.about_html || '';

          if (!name || !secretary_email) {
            skipped++;
            continue;
          }

          // Club logins must look like *club*@<this university's domain>.
          if (!club_email || !(await isClubEmailForUniversity(club_email, university_id))) {
            skipped++;
            rejected.push({ name, reason: 'club_email must look like something-club@university-domain' });
            continue;
          }

          // Sanitize about_html safely (allow basic formatting)
          about_html = sanitizeHtml(about_html, {
            allowedTags: ['p', 'b', 'i', 'em', 'strong', 'ul', 'ol', 'li', 'br', 'span', 'div', 'a'],
            allowedAttributes: {
              a: ['href', 'target', 'rel'],
              '*': ['style'],
            },
            allowedSchemes: ['http', 'https', 'mailto'],
          });

          // Get secretary ID
          const secResult = await pool.query(
            'SELECT id FROM users WHERE email = $1',
            [secretary_email]
          );
          const secretary_id = secResult.rows.length ? secResult.rows[0].id : null;

          // clubs.id has no default and the login column is `email`; the old
          // insert used a non-existent club_email column and no id, so every
          // row failed. Re-uploading a CSV skips clubs whose email already exists.
          // New clubs start with the setup wizard on first login.
          const result = await pool.query(
            `
            INSERT INTO clubs (id, name, description, logo_url, university_id, secretary_id, email, about_html)
            SELECT gen_random_uuid(), $1, $2, $3, $4, $5, $6::text, $7
             WHERE NOT EXISTS (SELECT 1 FROM clubs WHERE lower(email) = lower($6::text))
            RETURNING id
          `,
            [
              name,
              description,
              logo_url,
              university_id,
              secretary_id,
              club_email,
              about_html,
            ]
          );

          if (result.rowCount) inserted++;
          else skipped++;
        }

        await audit(req, {
          action: 'university.clubs_import', targetType: 'university', targetId: university_id,
          universityId: Number(university_id) || null, after: { rows: clubs.length, inserted, skipped },
        });
        return res.status(200).json({
          message: `${inserted} clubs uploaded successfully, ${skipped} skipped.`,
          rejected,
        });
      } catch (err) {
        console.error('Error uploading clubs:', err);
        return res.status(500).json({ error: 'Failed to upload clubs' });
      }
    });
});

module.exports = router;
