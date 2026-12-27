'use client';

import { useState, type ReactNode } from 'react';

/** Load a dialog on first opening, then preserve its draft between openings. */
export function DeferredPanel({ active, children }: { active: boolean; children: ReactNode }) {
  const [visited, setVisited] = useState(active);
  if (active && !visited) setVisited(true);
  return visited ? children : null;
}
