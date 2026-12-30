// Audit trail. Club accounts are shared credentials, so without this the
// system cannot answer "who deleted this event, and from where?".
//
// Every write route records one row through audit(). Pass the transaction's
// client so the change and its record commit or roll back together: a write
// that cannot be audited does not happen. The table refuses UPDATE and DELETE
// (sql/05_committee_audit.sql), so the history cannot be edited afterwards.
const crypto = require('crypto');
const pool = require('../../utils/db');

// Long HTML is summarised (length + hash) instead of copied: an About page can
// be 100,000 characters and the wizard saves often. The hash still shows
// whether two versions are the same.
const HTML_FIELDS = new Set(['about_html', 'custom_html']);
const USER_AGENT_LIMIT = 300;

function summarise(key, value) {
  if (!HTML_FIELDS.has(key) || value == null) return value;
  const text = String(value);
  return { length: text.length, sha256: crypto.createHash('sha256').update(text).digest('hex').slice(0, 16) };
}

function clean(row, fields) {
  if (!row) return null;
  const out = {};
  for (const key of fields || Object.keys(row)) {
    if (row[key] !== undefined) out[key] = summarise(key, row[key]);
  }
  return out;
}

/**
 * Changed fields only, as { before, after }, or null when nothing changed.
 * `fields` limits which columns are compared (defaults to every key in either row).
 */
function diff(before, after, fields) {
  const keys = fields || [...new Set([...Object.keys(before || {}), ...Object.keys(after || {})])];
  const changed = keys.filter((key) => JSON.stringify(before?.[key] ?? null) !== JSON.stringify(after?.[key] ?? null));
  if (!changed.length) return null;
  return { before: clean(before || {}, changed), after: clean(after || {}, changed) };
}

/** Who is acting, from the session. No session means the system itself. */
function actorFrom(req) {
  const user = req?.user;
  if (!user) return { type: 'system', id: null, label: null, universityId: null };
  if (user.type === 'club') {
    return { type: 'club_account', id: String(user.id), label: user.name || null, universityId: user.university_id ?? null };
  }
  return {
    type: 'person',
    id: String(user.id),
    label: [user.name, user.type].filter(Boolean).join(' · ') || null,
    universityId: user.university_id ?? null,
  };
}

/**
 * Record one action.
 *   action      dotted lower-case verb, e.g. 'event.update'
 *   targetType  'event' | 'club' | 'club_member' | ...
 *   targetId    id of the thing acted on
 *   clubId      the club whose history this belongs in (shown on its Activity tab)
 *   before/after  row snapshots; pass already-diffed values or use diff()
 *   label       what the target is called (an event title, a member's name),
 *               so the Activity tab can say "Edited RoboHack" after a rename
 * Throws on failure so the surrounding transaction rolls back.
 */
async function audit(req, entry, client = pool) {
  const actor = actorFrom(req);
  const userAgent = req?.get?.('user-agent');
  await client.query(
    `INSERT INTO audit_log (university_id, club_id, actor_type, actor_id, actor_label, action,
                            target_type, target_id, before, after, ip, user_agent)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
    [
      entry.universityId ?? actor.universityId,
      entry.clubId ?? null,
      entry.actorType || actor.type,
      actor.id,
      actor.label,
      entry.action,
      entry.targetType ?? null,
      entry.targetId == null ? null : String(entry.targetId),
      entry.before == null ? null : JSON.stringify(clean(entry.before)),
      entry.after == null && entry.label == null
        ? null
        : JSON.stringify({ ...clean(entry.after || {}), ...(entry.label == null ? {} : { _label: String(entry.label) }) }),
      req?.ip ? String(req.ip).replace(/^::ffff:/, '') : null,
      userAgent ? String(userAgent).slice(0, USER_AGENT_LIMIT) : null,
    ]
  );
}

// Phase 1 diagnostic logger for infrastructure events (worker start etc).
// Not an audit record: those go through audit() above.
function auditInfrastructure(action, fields = {}) {
  console.info(JSON.stringify({ component: 'infrastructure', action, ...fields, at: new Date().toISOString() }));
}

module.exports = { audit, diff, actorFrom, auditInfrastructure };
