const { test } = require('node:test');
const assert = require('node:assert/strict');
const { diff, actorFrom } = require('../services/audit');
const { toCsv, cell } = require('../utils/csv');

test('diff keeps only changed fields and returns null when nothing changed', () => {
  assert.equal(diff({ title: 'A', location: 'X' }, { title: 'A', location: 'X' }), null);
  assert.deepEqual(diff({ title: 'A', location: 'X' }, { title: 'B', location: 'X' }), {
    before: { title: 'A' }, after: { title: 'B' },
  });
});

test('diff compares objects by value (social links)', () => {
  assert.equal(diff({ social_links: { x: 'https://x.com/a' } }, { social_links: { x: 'https://x.com/a' } }), null);
  assert.ok(diff({ social_links: {} }, { social_links: { x: 'https://x.com/a' } }));
});

test('long HTML is summarised as length and hash, not copied', () => {
  const big = '<p>' + 'x'.repeat(50000) + '</p>';
  const change = diff({ about_html: null }, { about_html: big });
  assert.equal(change.before.about_html, null);
  assert.equal(change.after.about_html.length, big.length);
  assert.match(change.after.about_html.sha256, /^[0-9a-f]{16}$/);
});

test('actor types: club account, person, system', () => {
  assert.equal(actorFrom({ user: { type: 'club', id: 'c1', name: 'Robotics' } }).type, 'club_account');
  const person = actorFrom({ user: { type: 'student', id: 'u1', name: 'Riya' } });
  assert.equal(person.type, 'person');
  assert.equal(person.label, 'Riya · student');
  assert.equal(actorFrom({}).type, 'system');
});

test('CSV cells are quoted and formulas are neutralised', () => {
  assert.equal(cell('Riya'), '"Riya"');
  assert.equal(cell('say "hi"'), '"say ""hi"""');
  assert.equal(cell('=HYPERLINK("http://evil")'), '"\'=HYPERLINK(""http://evil"")"');
  for (const lead of ['+', '-', '@', '\t']) assert.ok(cell(lead + '1').startsWith('"\''));
  assert.equal(cell(null), '""');
  const csv = toCsv([{ key: 'name', title: 'Name' }], [{ name: 'A' }]);
  assert.ok(csv.startsWith('\uFEFF"Name"\r\n"A"'));
});
