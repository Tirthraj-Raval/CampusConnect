'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '../api/http';
import type { TemplateContext } from './tokens';

type ClubContext = Pick<TemplateContext, 'club' | 'members'>;

// One request per club, shared by every frame on the page. Entries expire so a
// committee change shows up without a full reload.
const TTL_MS = 60_000;
const cache = new Map<string, { at: number; promise: Promise<ClubContext> }>();

export function loadClubContext(clubId: string, fresh = false): Promise<ClubContext> {
  const hit = cache.get(clubId);
  if (hit && !fresh && Date.now() - hit.at < TTL_MS) return hit.promise;
  const promise = apiFetch(`/api/club/${encodeURIComponent(clubId)}/template-context`)
    .then(async (res) => (res.ok ? ((await res.json()) as ClubContext) : {}))
    // A failed load renders tokens as empty rather than leaving the page blank.
    .catch(() => ({}));
  cache.set(clubId, { at: Date.now(), promise });
  return promise;
}

/** Club data for tokens, or null while loading. Pass null to skip loading. */
export function useClubContext(clubId: string | null | undefined, refreshKey = 0) {
  const [state, setState] = useState<{ id: string; key: number; value: ClubContext } | null>(null);

  useEffect(() => {
    if (!clubId) return;
    let cancelled = false;
    loadClubContext(clubId, refreshKey > 0).then((value) => {
      if (!cancelled) setState({ id: clubId, key: refreshKey, value });
    });
    return () => {
      cancelled = true;
    };
  }, [clubId, refreshKey]);

  if (!clubId) return null;
  return state && state.id === clubId && state.key === refreshKey ? state.value : null;
}
