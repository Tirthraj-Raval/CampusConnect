'use client';
import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { History, Loader2, RefreshCw } from 'lucide-react';
import { useTabActive } from '../shared/RetainedTabs';
import { clubApi } from '../../../lib/api/club';
import { describeActivity, describeDevice } from '../../../lib/activity';
import { useDashboard } from './context';
import type { ActivityItem } from './types';

// The club account is shared, so this is how a club finds out who changed
// what: every change made from the account, newest first, with the time, IP
// address and browser it came from. Entries cannot be edited or deleted.
export default function ActivityTab() {
  const { clubId, containerVariants } = useDashboard();
  const active = useTabActive();
  const [items, setItems] = useState<ActivityItem[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (before?: ActivityItem['id']) => {
      if (!clubId) return;
      setLoading(true);
      setError(null);
      try {
        const res = await clubApi.activity(clubId, before);
        if (!res.ok) throw new Error();
        const data = await res.json();
        setItems((prev) => (before ? [...prev, ...data.items] : data.items));
        setHasMore(data.has_more);
      } catch {
        setError('Could not load activity. Try again.');
      } finally {
        setLoading(false);
      }
    },
    [clubId],
  );

  // Reload each time the tab is opened, so it shows changes made meanwhile.
  useEffect(() => {
    if (active) load();
  }, [active, load]);

  if (!active) return null;

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Activity</h2>
          <p className="text-sm text-gray-500">
            Everything changed from this club account. Useful when several people share the login.
          </p>
        </div>
        <button
          type="button"
          onClick={() => load()}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 divide-y">
        {items.length === 0 && !loading && !error && (
          <div className="p-10 text-center text-gray-400">
            <History className="w-8 h-8 mx-auto mb-2" />
            Nothing yet. Changes you make will show up here.
          </div>
        )}
        {items.map((item) => (
          <div key={item.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
            <p className="text-gray-800">{describeActivity(item)}</p>
            <p className="text-xs text-gray-500 sm:text-right shrink-0">
              {new Date(item.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
              {' · '}
              {[describeDevice(item.user_agent), item.ip].filter(Boolean).join(' · ')}
            </p>
          </div>
        ))}
        {error && <p className="p-5 text-sm text-red-600">{error}</p>}
        {loading && (
          <div className="p-5 flex justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
          </div>
        )}
      </div>

      {hasMore && !loading && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => load(items.at(-1)?.id)}
            className="px-5 py-2 rounded-lg bg-gray-100 text-sm font-semibold text-gray-700 hover:bg-gray-200"
          >
            Load older activity
          </button>
        </div>
      )}
    </motion.div>
  );
}
