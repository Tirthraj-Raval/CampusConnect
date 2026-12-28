'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { readError } from '../../lib/api/student';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

/**
 * Debounced autosave for onboarding forms.
 *
 * Changes are merged into one pending patch and sent after `delay` ms of quiet.
 * If the server rejects a field, the whole patch stays pending (the server
 * saves all-or-nothing), so fixing that field also saves the others.
 *
 * With `manual` on (editing something already live), nothing is sent until
 * `flush()`; `dirty` tells the page there are unsaved changes and `discard()`
 * drops them.
 */
export function useAutosave<T extends object, R>(
  save: (patch: Partial<T>) => Promise<Response>,
  onSaved?: (result: R) => void,
  delay = 700,
  manual = false,
) {
  const [status, setStatus] = useState<SaveStatus>('idle');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);
  const pending = useRef<Partial<T>>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlight = useRef<Promise<boolean> | null>(null);
  const saveRef = useRef(save);
  const onSavedRef = useRef(onSaved);
  const manualRef = useRef(manual);
  saveRef.current = save;
  onSavedRef.current = onSaved;
  manualRef.current = manual;

  const run = useCallback(async (): Promise<boolean> => {
    if (inFlight.current) await inFlight.current;
    const patch = { ...pending.current };
    if (!Object.keys(patch).length) return true;

    const attempt = (async () => {
      setStatus('saving');
      try {
        const res = await saveRef.current(patch);
        if (!res.ok) {
          const { message, field } = await readError(res, 'Could not save');
          setErrors((prev) => ({ ...prev, [field || '_form']: message }));
          setStatus('error');
          return false;
        }
        // Drop only what was sent and not changed again in the meantime.
        for (const key of Object.keys(patch) as (keyof T)[]) {
          if (pending.current[key] === patch[key]) delete pending.current[key];
        }
        setDirty(Object.keys(pending.current).length > 0);
        setErrors((prev) => {
          const next = { ...prev };
          delete next._form;
          for (const key of Object.keys(patch)) {
            delete next[key];
            for (const k of Object.keys(next)) if (k.startsWith(key + '.')) delete next[k];
          }
          return next;
        });
        onSavedRef.current?.((await res.json()) as R);
        setStatus('saved');
        return true;
      } catch {
        setErrors((prev) => ({ ...prev, _form: 'You seem to be offline. Changes will save when you edit again.' }));
        setStatus('error');
        return false;
      }
    })();
    inFlight.current = attempt;
    const ok = await attempt;
    inFlight.current = null;
    return ok;
  }, []);

  const queue = useCallback(
    (patch: Partial<T>) => {
      pending.current = { ...pending.current, ...patch };
      setDirty(true);
      if (timer.current) clearTimeout(timer.current);
      if (!manualRef.current) timer.current = setTimeout(run, delay);
    },
    [run, delay],
  );

  /** Save anything pending right now (before Continue / Save and exit). */
  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    return run();
  }, [run]);

  /** Forget unsaved changes (the page resets its fields from the saved copy). */
  const discard = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    pending.current = {};
    setDirty(false);
    setErrors({});
    setStatus('idle');
  }, []);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return { status, errors, setErrors, queue, flush, dirty, discard };
}
