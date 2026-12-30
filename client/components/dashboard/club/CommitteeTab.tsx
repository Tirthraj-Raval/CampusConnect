'use client';
import { useTabActive } from '../shared/RetainedTabs';
import { motion } from 'framer-motion';
import { ExternalLink } from 'lucide-react';
import CommitteeEditor from '../../committee/CommitteeEditor';
import { useDashboard } from './context';

// Committee cards shown on the club page (club_members). Decorative: members
// get no access to the club account.
export default function CommitteeTab() {
  const { containerVariants, itemVariants, committee, setCommittee, clubId } = useDashboard();
  const active = useTabActive();
  if (!active || !clubId) return null;

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold text-gray-800">Committee</h2>
        <a
          href={`/clubs/${clubId}/about`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:underline"
        >
          See it on your club page <ExternalLink className="w-4 h-4" />
        </a>
      </div>
      <motion.div variants={itemVariants} className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6">
        <CommitteeEditor clubId={clubId} members={committee} onChange={setCommittee} />
      </motion.div>
    </motion.div>
  );
}
