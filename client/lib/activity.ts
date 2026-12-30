import type { ActivityItem } from '../components/dashboard/club/types';

// Plain-English lines for the club's Activity tab. Unknown actions fall back
// to their code so a new action never shows up blank.

const FIELD_LABELS: Record<string, string> = {
  name: 'name',
  description: 'description',
  logo_url: 'logo',
  about_html: 'About page',
  social_links: 'social links',
  setup_step: 'setup progress',
  title: 'title',
  event_date: 'date',
  max_capacity: 'capacity',
  location: 'venue',
  status: 'status',
  poster_url: 'poster link',
  custom_html: 'event page',
  role_label: 'role',
  photo_url: 'photo',
};

const str = (value: unknown) => (typeof value === 'string' ? value : value == null ? '' : String(value));

function changedFields(item: ActivityItem) {
  // Keys starting with _ are context (like _label), not changed fields.
  const keys = Object.keys(item.after || item.before || {}).filter((k) => !k.startsWith('_'));
  return keys.map((k) => FIELD_LABELS[k] || k.replace(/_/g, ' '));
}

function listJoin(parts: string[]) {
  if (parts.length <= 1) return parts.join('');
  return `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`;
}

export function describeActivity(item: ActivityItem): string {
  const before = item.before || {};
  const after = item.after || {};
  const label = str(after._label);
  const eventTitle = str(after.title || before.title || label);
  const eventRef = eventTitle ? `"${eventTitle}"` : `event #${item.target_id}`;
  const card = label ? `${label}'s committee card` : 'a committee card';
  switch (item.action) {
    case 'auth.login':
      return 'Signed in';
    case 'club.update':
      return `Changed the club ${listJoin(changedFields(item))}`;
    case 'club.publish':
      return 'Published the club page';
    case 'club.logo_update':
      return 'Uploaded a new logo';
    case 'event.create':
      return `Created event ${eventRef}`;
    case 'event.update':
      return `Edited event ${eventRef}: ${listJoin(changedFields(item))}`;
    case 'event.delete':
      return `Deleted event ${eventRef}`;
    case 'member.add':
      return `Added ${str(after.name)} to the committee as ${str(after.role_label)}`;
    case 'member.update':
      return `Edited ${card}: ${listJoin(changedFields(item))}`;
    case 'member.reorder':
      return 'Changed the committee order';
    case 'member.photo_update':
      return `Changed the photo on ${card}`;
    case 'member.photo_remove':
      return `Removed the photo from ${card}`;
    case 'member.remove':
      return `Removed ${str(before.name)} from the committee`;
    case 'rsvp.export':
      return `Downloaded ${item.target_type === 'event' ? `the RSVP list for ${eventRef}` : 'all RSVPs'} (${str(after.rows)} rows)`;
    case 'feedback.export':
      return `Downloaded feedback (${str(after.rows)} rows)`;
    case 'certificate.issue':
      return `Issued ${str(after.count)} certificate${after.count === 1 ? '' : 's'} for ${eventRef}`;
    case 'notification.schedule':
      return `Scheduled a reminder for ${eventRef}`;
    case 'notification.broadcast':
      return `Sent a notification to ${str(after.recipients)} follower${after.recipients === 1 ? '' : 's'}`;
    default:
      return item.action;
  }
}

/** "Chrome on Windows" from a user agent, or null. */
export function describeDevice(userAgent: string | null): string | null {
  if (!userAgent) return null;
  const browser =
    /Edg\//.test(userAgent) ? 'Edge'
    : /OPR\//.test(userAgent) ? 'Opera'
    : /Firefox\//.test(userAgent) ? 'Firefox'
    : /Chrome\//.test(userAgent) ? 'Chrome'
    : /Safari\//.test(userAgent) ? 'Safari'
    : null;
  const os =
    /Windows/.test(userAgent) ? 'Windows'
    : /Android/.test(userAgent) ? 'Android'
    : /iPhone|iPad/.test(userAgent) ? 'iOS'
    : /Mac OS X/.test(userAgent) ? 'macOS'
    : /Linux/.test(userAgent) ? 'Linux'
    : null;
  if (!browser && !os) return 'Other device';
  return [browser, os].filter(Boolean).join(' on ');
}
