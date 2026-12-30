'use client';

import { useClubContext } from '../../lib/templates/useTemplateContext';
import { MemberAvatar } from './CommitteeEditor';

/**
 * The club's committee as a photo grid, in the club's chosen order. Skipped
 * when the About page already places {{club.members}} itself, so the team is
 * not shown twice. Renders nothing for a club without a committee.
 */
export default function MemberGallery({
  clubId,
  aboutHtml,
  title = 'Our committee',
}: {
  clubId: string;
  aboutHtml?: string | null;
  title?: string;
}) {
  const skip = Boolean(aboutHtml && /\{\{\s*club\.members\s*\}\}/.test(aboutHtml));
  const context = useClubContext(skip ? null : clubId);
  const members = context?.members || [];
  if (skip || !members.length) return null;

  return (
    <section aria-label={title}>
      <h3 className="text-xl font-bold text-gray-800 mb-4">{title}</h3>
      <ul className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5">
        {members.map((m, i) => (
          <li key={`${m.name}-${i}`} className="flex flex-col items-center text-center">
            <MemberAvatar member={{ name: m.name, photo: m.photo ?? null }} size="w-20 h-20" />
            <p className="mt-2 font-semibold text-gray-800 text-sm leading-tight">{m.name}</p>
            {m.role && <p className="text-xs text-emerald-700 mt-0.5">{m.role}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
