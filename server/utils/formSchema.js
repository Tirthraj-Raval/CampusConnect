// Dynamic forms: validation of the questions a club builds (the schema) and of
// the answers a student sends. The browser checks too, but only these checks
// count: every answer is re-validated here against the stored schema.
const crypto = require('crypto');
const { ValidationError } = require('./identity');

const FIELD_TYPES = [
  'text', 'long_text', 'email', 'phone', 'number', 'select', 'multi_select', 'date', 'checkbox', 'file', 'roll_number',
];
const MAX_FIELDS = 30;
const MAX_FILE_FIELDS = 5;
const MAX_OPTIONS = 50;
const TEXT_LIMIT = 500;
const LONG_TEXT_LIMIT = 5000;
const ID_PATTERN = /^[a-z][a-z0-9_]{0,39}$/;

const clean = (value, limit) => String(value ?? '').trim().replace(/\s+/g, ' ').slice(0, limit);

/** Validates and normalises a club's form. Returns { fields: [...] }. */
function validateSchema(input) {
  const fields = Array.isArray(input?.fields) ? input.fields : null;
  if (!fields) throw new ValidationError('registration_form', 'The form is missing its questions');
  if (fields.length > MAX_FIELDS) throw new ValidationError('registration_form', `A form can have up to ${MAX_FIELDS} questions`);

  const ids = new Set();
  const out = fields.map((raw, index) => {
    const n = index + 1;
    const type = String(raw?.type || '');
    if (!FIELD_TYPES.includes(type)) throw new ValidationError('registration_form', `Question ${n} has an unknown type`);
    const label = clean(raw.label, 200);
    if (!label) throw new ValidationError('registration_form', `Question ${n} needs a title`);
    let id = String(raw.id || '');
    if (!ID_PATTERN.test(id) || ids.has(id)) id = 'f_' + crypto.randomBytes(4).toString('hex');
    ids.add(id);
    const field = { id, type, label, required: Boolean(raw.required) };
    const help = clean(raw.help, 300);
    if (help) field.help = help;
    if (type === 'select' || type === 'multi_select') {
      const options = [...new Set((Array.isArray(raw.options) ? raw.options : []).map((o) => clean(o, 100)).filter(Boolean))];
      if (options.length < 1) throw new ValidationError('registration_form', `Question ${n} ("${label}") needs at least one option`);
      if (options.length > MAX_OPTIONS) throw new ValidationError('registration_form', `Question ${n} can have up to ${MAX_OPTIONS} options`);
      field.options = options;
    }
    // The roll number always comes from the student's profile.
    if (type === 'roll_number') field.required = true;
    return field;
  });
  if (out.filter((f) => f.type === 'file').length > MAX_FILE_FIELDS) {
    throw new ValidationError('registration_form', `A form can ask for up to ${MAX_FILE_FIELDS} files`);
  }
  if (out.filter((f) => f.type === 'roll_number').length > 1) {
    throw new ValidationError('registration_form', 'Ask for the roll number only once');
  }
  return { fields: out };
}

function answerError(field, message) {
  return new ValidationError(`answers.${field.id}`, `${field.label}: ${message}`);
}

/**
 * Checks a student's answers against the schema.
 *   answers  object keyed by field id (from the browser)
 *   fileIds  set of field ids that came with an uploaded file in this request
 *   keptFileIds  field ids whose file from an earlier submission is being kept
 *   student  the signed-in user row (for roll_number)
 * Returns the cleaned answers. Unknown keys are dropped.
 */
function validateAnswers(schema, answers, { fileIds = new Set(), keptFileIds = new Set(), student = {} } = {}) {
  const input = answers && typeof answers === 'object' && !Array.isArray(answers) ? answers : {};
  const out = {};
  for (const field of schema.fields || []) {
    const raw = input[field.id];
    const empty = raw == null || (typeof raw === 'string' && raw.trim() === '') || (Array.isArray(raw) && raw.length === 0);

    switch (field.type) {
      case 'roll_number': {
        if (!student.roll_number) throw answerError(field, 'add your roll number to your profile first');
        out[field.id] = student.roll_number;
        continue;
      }
      case 'file': {
        const has = fileIds.has(field.id) || keptFileIds.has(field.id);
        if (field.required && !has) throw answerError(field, 'attach a file');
        continue;
      }
      case 'checkbox': {
        const value = raw === true || raw === 'true' || raw === 'on';
        // A required checkbox is a confirmation ("I agree ..."), so it must be ticked.
        if (field.required && !value) throw answerError(field, 'please tick this box');
        out[field.id] = value;
        continue;
      }
      default:
        break;
    }

    if (empty) {
      if (field.required) throw answerError(field, 'this question is required');
      continue;
    }

    switch (field.type) {
      case 'text':
        out[field.id] = clean(raw, TEXT_LIMIT);
        break;
      case 'long_text': {
        const text = String(raw).trim();
        if (text.length > LONG_TEXT_LIMIT) throw answerError(field, `keep it under ${LONG_TEXT_LIMIT} characters`);
        out[field.id] = text;
        break;
      }
      case 'email': {
        const text = String(raw).trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text) || text.length > 200) throw answerError(field, 'enter a valid email');
        out[field.id] = text;
        break;
      }
      case 'phone': {
        const text = String(raw).replace(/[\s()-]/g, '');
        if (!/^\+?[0-9]{7,15}$/.test(text)) throw answerError(field, 'enter a valid phone number');
        out[field.id] = text;
        break;
      }
      case 'number': {
        const value = Number(raw);
        if (!Number.isFinite(value) || Math.abs(value) > 1e9) throw answerError(field, 'enter a number');
        out[field.id] = value;
        break;
      }
      case 'date': {
        const text = String(raw).trim();
        if (!/^\d{4}-\d{2}-\d{2}$/.test(text) || Number.isNaN(Date.parse(text + 'T00:00:00Z'))) throw answerError(field, 'pick a date');
        out[field.id] = text;
        break;
      }
      case 'select': {
        const text = String(raw);
        if (!field.options.includes(text)) throw answerError(field, 'choose one of the options');
        out[field.id] = text;
        break;
      }
      case 'multi_select': {
        const values = (Array.isArray(raw) ? raw : [raw]).map(String);
        if (values.some((v) => !field.options.includes(v))) throw answerError(field, 'choose from the options');
        out[field.id] = [...new Set(values)];
        if (field.required && !out[field.id].length) throw answerError(field, 'choose at least one');
        break;
      }
      default:
        break;
    }
  }
  return out;
}

/** Text for CSV exports and the review queue. */
function answerText(field, value) {
  if (value == null) return '';
  if (Array.isArray(value)) return value.join('; ');
  if (field.type === 'checkbox') return value ? 'Yes' : 'No';
  return String(value);
}

module.exports = { FIELD_TYPES, MAX_FIELDS, validateSchema, validateAnswers, answerText };
