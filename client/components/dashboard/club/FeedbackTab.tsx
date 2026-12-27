'use client';
import { useTabActive } from '../shared/RetainedTabs';

import { motion } from 'framer-motion';
import { Star, Download } from 'lucide-react';
import { apiFetch, API_BASE } from '../../../lib/api/http';
import { useDashboard } from './context';

export default function FeedbackTab() {
  const {
    containerVariants,
    itemVariants,
    feedback,
    getStats,
    events,
    getTimeSince,
    clubId,
    clubData,
    showSuccessToast,
    showErrorToast,
  } = useDashboard();
  const handleExportFeedback = async () => {
    try {
      const res = await apiFetch(`${API_BASE}/api/clubs/${clubId}/feedbacks/exports`, {});
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${clubData?.name}-feedback.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      showSuccessToast('Feedback exported successfully');
    } catch (error) {
      console.error('Error exporting feedback:', error);
      showErrorToast('Failed to export feedback');
    }
  };

  const renderFeedback = () => (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-800">Event Feedback</h2>
        <motion.button
          onClick={handleExportFeedback}
          className="px-6 py-3 bg-gradient-to-r from-yellow-500 to-orange-500 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <Download className="w-5 h-5 mr-2 inline" />
          Export Feedback
        </motion.button>
      </div>

      {/* Feedback Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div
          variants={itemVariants}
          className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100"
        >
          <div className="text-center">
            <h3 className="text-lg font-semibold text-gray-800 mb-2">Total Feedback</h3>
            <p className="text-3xl font-bold text-blue-500">{feedback.length}</p>
          </div>
        </motion.div>

        <motion.div
          variants={itemVariants}
          className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100"
        >
          <div className="text-center">
            <h3 className="text-lg font-semibold text-gray-800 mb-2">Average Rating</h3>
            <p className="text-3xl font-bold text-yellow-500">{getStats().avgRating}★</p>
          </div>
        </motion.div>

        <motion.div
          variants={itemVariants}
          className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100"
        >
          <div className="text-center">
            <h3 className="text-lg font-semibold text-gray-800 mb-2">Response Rate</h3>
            <p className="text-3xl font-bold text-green-500">
              {events.length > 0 ? Math.round((feedback.length / events.length) * 100) : 0}%
            </p>
          </div>
        </motion.div>
      </div>

      {/* Feedback List */}
      <motion.div
        variants={itemVariants}
        className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100"
      >
        <h3 className="text-xl font-bold text-gray-800 mb-6">Recent Feedback</h3>
        <div className="space-y-6">
          {feedback.slice(0, 10).map((item) => (
            <div
              key={item.id}
              className="border-l-4 border-yellow-500 pl-6 py-4 bg-gray-50 rounded-r-xl"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h4 className="font-semibold text-gray-800">{item.event_title}</h4>
                  <p className="text-sm text-gray-600">{item.user_name || 'Anonymous'}</p>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="flex text-yellow-400">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${i < item.rating ? 'fill-current' : ''}`}
                      />
                    ))}
                  </div>
                  <span className="text-sm text-gray-500">{getTimeSince(item.submitted_at)}</span>
                </div>
              </div>
              {item.comment && <p className="text-gray-700 italic">"{item.comment}"</p>}
            </div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
  const active = useTabActive();
  if (!active) return null;
  return renderFeedback();
}
