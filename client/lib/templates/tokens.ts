/**
 * Template tokens for club About pages and event pages.
 *
 * Order matters for safety: the stored HTML is sanitised first (server on save,
 * client again in HtmlFrame), then tokens are replaced with HTML-escaped values,
 * then HtmlFrame sanitises the result once more. A club name like
 * `<img onerror=...>` therefore always shows up as text.
 */

export type TemplateMember = { name: string; role?: string | null; photo?: string | null };

export type TemplateEvent = {
  id?: string | number | null;
  title?: string | null;
  description?: string | null;
  event_date?: string | null;
  date?: string | null;
  location?: string | null;
  max_capacity?: number | null;
};

export type TemplateContext = {
  club?: { id?: string; name?: string | null; description?: string | null; logo_url?: string | null } | null;
  members?: TemplateMember[];
  event?: TemplateEvent | null;
  /** Site origin for links such as {{event.register_url}}. */
  origin?: string;
};

export type TokenInfo = { token: string; label: string; scope: 'club' | 'event' };

/** Shown in the editor guide, in this order. */
export const TOKENS: TokenInfo[] = [
  { token: '{{club.name}}', label: 'Club name', scope: 'club' },
  { token: '{{club.description}}', label: 'Short description', scope: 'club' },
  { token: '{{club.logo_url}}', label: 'Logo image link (use in <img src="...">)', scope: 'club' },
  { token: '{{club.members}}', label: 'Committee photo grid', scope: 'club' },
  { token: '{{club.about_url}}', label: 'Link to your About page', scope: 'club' },
  { token: '{{event.title}}', label: 'Event title', scope: 'event' },
  { token: '{{event.date}}', label: 'Event date, e.g. Sat, 10 January 2027', scope: 'event' },
  { token: '{{event.venue}}', label: 'Venue', scope: 'event' },
  { token: '{{event.description}}', label: 'Event description', scope: 'event' },
  { token: '{{event.capacity}}', label: 'Maximum seats', scope: 'event' },
  { token: '{{event.register_url}}', label: 'Link students use to RSVP', scope: 'event' },
];

const TOKEN_PATTERN = /\{\{\s*(club|event)\.([a-z_]+)\s*\}\}/gi;

export function hasTokens(html: string | null | undefined) {
  if (!html) return false;
  TOKEN_PATTERN.lastIndex = 0;
  return TOKEN_PATTERN.test(html);
}

export function escapeHtml(text: unknown) {
  return String(text ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string,
  );
}

function safeUrl(value: string | null | undefined) {
  if (!value) return '';
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
  } catch {
    return '';
  }
}

/** A plain initials avatar, so a missing logo or photo never shows a broken image. */
export function initialsAvatar(name: string | null | undefined, bg = '#d1fae5', fg = '#047857') {
  const initials =
    String(name || '?')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('') || '?';
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">` +
    `<rect width="120" height="120" fill="${bg}"/>` +
    `<text x="60" y="60" dy=".35em" text-anchor="middle" font-family="Arial,sans-serif" font-size="44" font-weight="700" fill="${fg}">${escapeHtml(initials)}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Dates from the database come as ISO strings; the event form gives YYYY-MM-DD. */
export function formatEventDate(value: string | null | undefined) {
  if (!value) return '';
  const plain = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const date = plain ? new Date(+plain[1], +plain[2] - 1, +plain[3]) : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }).format(date);
}

const titleCase = (text: string) => text.replace(/\b\w/g, (c) => c.toUpperCase());

export function membersHtml(members: TemplateMember[]) {
  if (!members.length) return '';
  const items = members
    .map((m) => {
      const photo = safeUrl(m.photo) || initialsAvatar(m.name);
      const role = m.role ? `<span>${escapeHtml(titleCase(m.role))}</span>` : '';
      return `<figure class="cc-member"><img src="${escapeHtml(photo)}" alt="${escapeHtml(m.name)}" loading="lazy"><figcaption><strong>${escapeHtml(m.name)}</strong>${role}</figcaption></figure>`;
    })
    .join('');
  return `<div class="cc-members">${items}</div>`;
}

// Used by the editor preview so a half-filled event or a club without a
// committee still shows what the finished page will look like.
const SAMPLE: Required<Pick<TemplateContext, 'members'>> & { event: TemplateEvent; clubName: string } = {
  clubName: 'Your club name',
  event: {
    title: 'Event title',
    description: 'A short description of the event.',
    location: 'Venue',
    max_capacity: 100,
  },
  members: [
    { name: 'Aarav Shah', role: 'secretary' },
    { name: 'Diya Patel', role: 'editor' },
    { name: 'Kabir Mehta', role: 'member' },
  ],
};

/**
 * Replaces tokens in already-sanitised HTML. With `preview`, missing values use
 * sample text instead of disappearing. Unknown tokens are left as typed so a
 * typo stays visible in the preview.
 */
export function renderTokens(cleanHtml: string, ctx: TemplateContext, preview = false) {
  const club = ctx.club || {};
  const event = ctx.event || {};
  const origin = ctx.origin || '';
  const members = ctx.members?.length ? ctx.members : preview ? SAMPLE.members : [];
  const pick = (value: unknown, sample: unknown) =>
    value !== null && value !== undefined && String(value).trim() !== '' ? value : preview ? sample : '';

  const values: Record<string, () => string> = {
    'club.name': () => escapeHtml(pick(club.name, SAMPLE.clubName)),
    'club.description': () => escapeHtml(pick(club.description, 'A short description of your club.')),
    'club.logo_url': () => escapeHtml(safeUrl(club.logo_url) || initialsAvatar(club.name || SAMPLE.clubName)),
    'club.members': () => membersHtml(members),
    'club.about_url': () => (club.id && origin ? escapeHtml(`${origin}/clubs/${club.id}/about`) : '#'),
    'event.title': () => escapeHtml(pick(event.title, SAMPLE.event.title)),
    'event.date': () =>
      escapeHtml(formatEventDate(event.event_date || event.date) || (preview ? 'Event date' : '')),
    'event.venue': () => escapeHtml(pick(event.location, SAMPLE.event.location)),
    'event.description': () => escapeHtml(pick(event.description, SAMPLE.event.description)),
    'event.capacity': () => escapeHtml(pick(event.max_capacity || null, SAMPLE.event.max_capacity)),
    'event.register_url': () =>
      event.id !== null && event.id !== undefined && origin ? escapeHtml(`${origin}/events/${event.id}`) : '#',
  };

  return cleanHtml.replace(TOKEN_PATTERN, (match, scope: string, name: string) => {
    const value = values[`${scope.toLowerCase()}.${name.toLowerCase()}`];
    return value ? value() : match;
  });
}
