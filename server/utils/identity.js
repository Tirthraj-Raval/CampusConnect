// Validation and normalisation for student identity fields and club setup.
// The database has matching CHECK constraints (sql/04_identity_onboarding.sql);
// these give readable errors before a query ever runs.
const pool = require('./db');

const SOCIAL_KEYS = ['website', 'instagram', 'linkedin', 'x', 'youtube'];
const CLUB_SETUP_STEPS = 5;

class ValidationError extends Error {
  constructor(field, message) {
    super(message);
    this.field = field;
    this.status = 400;
  }
}

const has = (body, key) => Object.prototype.hasOwnProperty.call(body, key);
const blank = (value) => value == null || String(value).trim() === '';

function rollNumber(value) {
  if (blank(value)) return null;
  const v = String(value).trim().toUpperCase();
  if (!/^[A-Z0-9/_-]{3,32}$/.test(v)) {
    throw new ValidationError('roll_number', 'Roll number must be 3-32 letters, digits, /, _ or -');
  }
  return v;
}

function year(value) {
  if (blank(value)) return null;
  const v = Number(value);
  if (!Number.isInteger(v) || v < 1 || v > 6) throw new ValidationError('year', 'Year must be between 1 and 6');
  return v;
}

function program(value) {
  if (blank(value)) return null;
  const v = String(value).trim().replace(/\s+/g, ' ');
  if (v.length < 2 || v.length > 80) throw new ValidationError('program', 'Programme must be 2-80 characters');
  return v;
}

function phone(value) {
  if (blank(value)) return null;
  const v = String(value).replace(/[\s()-]/g, '');
  if (!/^\+?[0-9]{7,15}$/.test(v)) throw new ValidationError('phone', 'Enter a valid phone number');
  return v;
}

function name(value) {
  const v = String(value ?? '').trim().replace(/\s+/g, ' ');
  if (v.length < 2 || v.length > 100) throw new ValidationError('name', 'Name must be 2-100 characters');
  return v;
}

function httpUrl(value, field) {
  if (blank(value)) return null;
  const v = String(value).trim();
  let url;
  try { url = new URL(v); } catch { throw new ValidationError(field, 'Enter a full link starting with https://'); }
  if (!['http:', 'https:'].includes(url.protocol) || v.length > 500) {
    throw new ValidationError(field, 'Enter a full link starting with https://');
  }
  return url.toString();
}

function socialLinks(value) {
  if (value == null) return {};
  if (typeof value !== 'object' || Array.isArray(value)) throw new ValidationError('social_links', 'Invalid social links');
  const out = {};
  for (const key of SOCIAL_KEYS) {
    const link = httpUrl(value[key], 'social_links.' + key);
    if (link) out[key] = link;
  }
  return out;
}

function setupStep(value) {
  const v = Number(value);
  if (!Number.isInteger(v) || v < 0 || v > CLUB_SETUP_STEPS) throw new ValidationError('setup_step', 'Invalid step');
  return v;
}

/** Fields a student must fill before the dashboard opens. */
function missingOnboardingFields(user) {
  return ['roll_number', 'year', 'program'].filter((key) => blank(user[key]));
}

function studentNeedsOnboarding(user) {
  return user?.type === 'student' && !user.onboarding_completed_at;
}

function clubNeedsSetup(club) {
  return club?.type === 'club' && !club.setup_completed_at;
}

/** University for an email address, via universities.domain or university_domains. */
async function universityIdForEmail(email) {
  const domain = String(email || '').split('@')[1]?.toLowerCase();
  if (!domain) return null;
  const { rows } = await pool.query(
    `SELECT id FROM universities WHERE lower(domain) = $1
     UNION ALL
     SELECT university_id FROM university_domains WHERE lower(domain) = $1 AND university_id IS NOT NULL
     LIMIT 1`,
    [domain]
  );
  return rows[0]?.id ?? null;
}

/** Club login emails look like *club*@<one of the university's domains>. */
async function isClubEmailForUniversity(email, universityId) {
  const match = /^[^@\s]*club[^@\s]*@([^@\s]+)$/i.exec(String(email || '').trim());
  if (!match) return false;
  const { rows } = await pool.query(
    `SELECT 1 FROM universities WHERE id = $1 AND lower(domain) = $2
     UNION ALL
     SELECT 1 FROM university_domains WHERE university_id = $1 AND lower(domain) = $2
     LIMIT 1`,
    [universityId, match[1].toLowerCase()]
  );
  return rows.length > 0;
}

/** Turn a unique-violation on the roll number index into a readable 409. */
function rollNumberConflict(err) {
  return err?.code === '23505' && /roll_number/.test(err.constraint || '');
}

function sendError(res, err, fallback) {
  if (err instanceof ValidationError) return res.status(400).json({ error: err.message, field: err.field });
  if (rollNumberConflict(err)) {
    return res.status(409).json({ error: 'This roll number is already registered', field: 'roll_number' });
  }
  if (err?.code === '23514') return res.status(400).json({ error: 'Some values are not valid' });
  // Raised by the enforce_same_university trigger (sql/05_committee_audit.sql).
  if (err?.code === 'CC403') return res.status(403).json({ error: 'That belongs to a different university' });
  if (err?.status === 403 || err?.status === 404) return res.status(err.status).json({ error: err.message });
  console.error(fallback, err);
  return res.status(500).json({ error: fallback });
}

module.exports = {
  CLUB_SETUP_STEPS,
  SOCIAL_KEYS,
  ValidationError,
  has,
  blank,
  rollNumber,
  year,
  program,
  phone,
  name,
  httpUrl,
  socialLinks,
  setupStep,
  missingOnboardingFields,
  studentNeedsOnboarding,
  clubNeedsSetup,
  universityIdForEmail,
  isClubEmailForUniversity,
  sendError,
};
