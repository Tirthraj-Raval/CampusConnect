process.env.ENV_FILE = require('path').join(__dirname, 'no-env-file');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const identity = require('../utils/identity');

test('roll numbers are trimmed, upper-cased and format-checked', () => {
  assert.equal(identity.rollNumber('  au2240123 '), 'AU2240123');
  assert.equal(identity.rollNumber('21/CSE-04'), '21/CSE-04');
  assert.equal(identity.rollNumber(''), null);
  for (const bad of ['ab', 'has space', 'x'.repeat(33), "1'; drop"]) {
    assert.throws(() => identity.rollNumber(bad), { field: 'roll_number' });
  }
});

test('year, programme and phone follow the database constraints', () => {
  assert.equal(identity.year('3'), 3);
  assert.throws(() => identity.year(0), { field: 'year' });
  assert.throws(() => identity.year(2.5), { field: 'year' });
  assert.equal(identity.program('  B.Tech    CSE '), 'B.Tech CSE');
  assert.throws(() => identity.program('x'), { field: 'program' });
  assert.equal(identity.phone('+91 98765-43210'), '+919876543210');
  assert.throws(() => identity.phone('12ab'), { field: 'phone' });
});

test('links must be http(s) and social links keep only known keys', () => {
  assert.equal(identity.httpUrl('https://example.com/a', 'x'), 'https://example.com/a');
  for (const bad of ['javascript:alert(1)', 'data:text/html,hi', 'example.com']) {
    assert.throws(() => identity.httpUrl(bad, 'x'));
  }
  assert.deepEqual(
    identity.socialLinks({ instagram: 'https://instagram.com/c', other: 'https://x.y', website: '' }),
    { instagram: 'https://instagram.com/c' }
  );
});

test('onboarding and setup state', () => {
  assert.deepEqual(identity.missingOnboardingFields({ roll_number: 'A1B', year: null, program: ' ' }), ['year', 'program']);
  assert.equal(identity.studentNeedsOnboarding({ type: 'student', onboarding_completed_at: null }), true);
  assert.equal(identity.studentNeedsOnboarding({ type: 'superadmin', onboarding_completed_at: null }), false);
  assert.equal(identity.clubNeedsSetup({ type: 'club', setup_completed_at: '2026-12-27' }), false);
  assert.throws(() => identity.setupStep(6));
});
