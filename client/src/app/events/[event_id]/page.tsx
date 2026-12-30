'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { apiFetch } from '../../../../lib/api/http';
import { OnboardingFrame } from '../../../../components/onboarding/parts';

/**
 * Shareable event link, used by {{event.register_url}} in club pages.
 * Students land on their dashboard with the event open so they can RSVP there.
 */
export default function EventLinkPage({ params }: { params: Promise<{ event_id: string }> }) {
  const { event_id } = use(params);
  const router = useRouter();
  const [loggedOut, setLoggedOut] = useState(false);

  useEffect(() => {
    document.title = 'CampusConnect - Event';
    if (!/^\d+$/.test(event_id)) {
      router.replace('/');
      return;
    }
    (async () => {
      const res = await apiFetch('/api/auth/me').catch(() => null);
      const session = res?.ok ? await res.json() : null;
      if (session?.type === 'student') {
        router.replace(`/students/${session.user.id}/dashboard?event=${event_id}`);
      } else if (session?.type === 'club') {
        router.replace(`/clubs/${session.user.id}/dashboard`);
      } else {
        setLoggedOut(true);
      }
    })();
  }, [event_id, router]);

  return (
    <OnboardingFrame>
      {loggedOut ? (
        <div className="text-center space-y-4 py-6">
          <h1 className="text-2xl font-bold text-gray-800">Log in to see this event</h1>
          <p className="text-gray-600">Sign in with your university account, then open the link again to RSVP.</p>
          <Link
            href="/student-login"
            className="inline-block px-6 py-3 bg-emerald-600 text-white font-semibold rounded-full hover:bg-emerald-700"
          >
            Student login
          </Link>
        </div>
      ) : (
        <div className="flex items-center justify-center gap-3 py-16 text-gray-500">
          <Loader2 className="w-6 h-6 animate-spin" /> Opening event...
        </div>
      )}
    </OnboardingFrame>
  );
}
