'use client';

import Link from 'next/link';
import { Sparkles } from 'lucide-react';
import { CLUB_SETUP_STEPS } from '../../../lib/api/club';
import type { ClubData } from './types';

/** Shown on the dashboard until the setup wizard is published. */
export default function SetupBanner({ club }: { club: ClubData }) {
  if (club.setup_completed_at) return null;
  const percent = Math.round(((club.setup_step || 0) / CLUB_SETUP_STEPS) * 100);
  return (
    <div className="mb-6 bg-gradient-to-r from-emerald-500 to-sky-500 rounded-2xl p-5 text-white shadow-lg flex flex-col sm:flex-row sm:items-center gap-4">
      <Sparkles className="w-8 h-8 shrink-0" />
      <div className="flex-1">
        <p className="font-semibold">Club setup {percent}% complete</p>
        <p className="text-sm text-white/90">
          Your club is hidden from the directory and search until you publish it.
        </p>
        <div className="mt-2 h-2 bg-white/30 rounded-full overflow-hidden">
          <div className="h-full bg-white rounded-full transition-all" style={{ width: `${percent}%` }} />
        </div>
      </div>
      <Link
        href="/onboarding/club"
        className="bg-white text-emerald-600 font-semibold px-5 py-2 rounded-full shadow hover:bg-emerald-50 transition text-center"
      >
        Resume setup
      </Link>
    </div>
  );
}
