/**
 * Fetch lazily loaded tab and dialog code in the background once the dashboard
 * is on screen, so the first click on a tab or dialog opens without a blank
 * loading gap. First-load JavaScript is unchanged. Returns an effect cleanup.
 */
export function preloadAfterPaint(loaders: Array<() => Promise<unknown>>) {
  const id = window.setTimeout(() => {
    for (const load of loaders) load().catch(() => {});
  }, 0);
  return () => window.clearTimeout(id);
}
