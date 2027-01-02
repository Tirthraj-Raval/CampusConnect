const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validateSchema, validateAnswers, answerText } = require('../utils/formSchema');

const schema = validateSchema({
  fields: [
    { id: 'team', type: 'text', label: 'Team name', required: true },
    { id: 'size', type: 'select', label: 'Team size', options: ['1', '2', '3', '3'], required: true },
    { id: 'langs', type: 'multi_select', label: 'Languages', options: ['C++', 'Python'] },
    { id: 'mail', type: 'email', label: 'Email' },
    { id: 'phone', type: 'phone', label: 'Phone' },
    { id: 'roll', type: 'roll_number', label: 'Roll number' },
    { id: 'agree', type: 'checkbox', label: 'I agree to the rules', required: true },
    { id: 'resume', type: 'file', label: 'Resume' },
    { id: 'dob', type: 'date', label: 'Date' },
  ],
});
const student = { roll_number: 'TS2240001' };
const good = { team: '  Bit   Busters ', size: '2', langs: ['Python', 'Python'], mail: 'A@B.CO', phone: '98765 43210', agree: true, dob: '2027-01-02', extra: 'dropped' };

test('schema: options de-duplicated, roll number forced required, bad ids replaced', () => {
  assert.deepEqual(schema.fields[1].options, ['1', '2', '3']);
  assert.equal(schema.fields[5].required, true);
  const s = validateSchema({ fields: [{ id: 'Bad Id!', type: 'text', label: 'X' }, { id: 'a', type: 'text', label: 'Y' }, { id: 'a', type: 'text', label: 'Z' }] });
  assert.match(s.fields[0].id, /^f_[0-9a-f]{8}$/);
  assert.notEqual(s.fields[1].id, s.fields[2].id);
});

test('schema: rejects unknown types, missing titles, empty selects, too many questions', () => {
  assert.throws(() => validateSchema({ fields: [{ type: 'script', label: 'x' }] }), /unknown type/);
  assert.throws(() => validateSchema({ fields: [{ type: 'text', label: '  ' }] }), /needs a title/);
  assert.throws(() => validateSchema({ fields: [{ type: 'select', label: 'Pick', options: [] }] }), /at least one option/);
  assert.throws(() => validateSchema({ fields: Array.from({ length: 31 }, () => ({ type: 'text', label: 'q' })) }), /up to 30/);
  assert.throws(() => validateSchema({}), /missing/);
});

test('answers: cleaned, unknown keys dropped, roll number from profile', () => {
  const out = validateAnswers(schema, { ...good, roll: 'FAKE' }, { student });
  assert.equal(out.team, 'Bit Busters');
  assert.deepEqual(out.langs, ['Python']);
  assert.equal(out.mail, 'a@b.co');
  assert.equal(out.phone, '9876543210');
  assert.equal(out.roll, 'TS2240001');
  assert.equal(out.extra, undefined);
});

test('answers: required, options, formats, checkbox and files', () => {
  assert.throws(() => validateAnswers(schema, { ...good, team: '' }, { student }), /Team name: this question is required/);
  assert.throws(() => validateAnswers(schema, { ...good, size: '9' }, { student }), /choose one of the options/);
  assert.throws(() => validateAnswers(schema, { ...good, langs: ['Rust'] }, { student }), /choose from the options/);
  assert.throws(() => validateAnswers(schema, { ...good, mail: 'nope' }, { student }), /valid email/);
  assert.throws(() => validateAnswers(schema, { ...good, agree: false }, { student }), /tick this box/);
  assert.throws(() => validateAnswers(schema, good, { student: {} }), /roll number to your profile/);
  const withFile = validateSchema({ fields: [{ id: 'cv', type: 'file', label: 'CV', required: true }] });
  assert.throws(() => validateAnswers(withFile, {}, {}), /attach a file/);
  assert.deepEqual(validateAnswers(withFile, {}, { fileIds: new Set(['cv']) }), {});
  assert.deepEqual(validateAnswers(withFile, {}, { keptFileIds: new Set(['cv']) }), {});
});

test('answerText for exports', () => {
  assert.equal(answerText({ type: 'checkbox' }, true), 'Yes');
  assert.equal(answerText({ type: 'multi_select' }, ['a', 'b']), 'a; b');
  assert.equal(answerText({ type: 'text' }, undefined), '');
});
