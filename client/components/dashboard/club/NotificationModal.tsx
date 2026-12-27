'use client';

import { Modal } from '../shared/Modal';
import { FormField } from '../shared/FormField';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { apiFetch, API_BASE } from '../../../lib/api/http';
import { useDashboard } from './context';

export default function NotificationModal() {
  const {
    isNotificationModalOpen,
    setIsNotificationModalOpen,
    selectedEventId,
    setSelectedEventId,
    events,
    showErrorToast,
    clubId,
    showSuccessToast,
  } = useDashboard();
  const [message, setMessage] = useState('');

  const handleSendNotification = async () => {
    if (!selectedEventId || !message.trim()) {
      showErrorToast('Please select an event and enter a message');
      return;
    }

    try {
      const res = await apiFetch(
        `${API_BASE}/api/clubs/${clubId}/events/${selectedEventId}/notify`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ eventId: selectedEventId, message }),
        },
      );

      if (res.ok) {
        showSuccessToast('Notification sent successfully');
        setIsNotificationModalOpen(false);
        setMessage('');
        setSelectedEventId('');
      } else {
        showErrorToast('Failed to send notification');
      }
    } catch (error) {
      console.error('Error sending notification:', error);
      showErrorToast('Failed to send notification');
    }
  };
  return (
    <AnimatePresence>
      {isNotificationModalOpen && (
        <Modal
          backdrop={{
            initial: { opacity: 0 },
            animate: { opacity: 1 },
            exit: { opacity: 0 },
            className:
              'fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4',
            onClick: () => setIsNotificationModalOpen(false),
          }}
          panel={{
            initial: { scale: 0.8, opacity: 0 },
            animate: { scale: 1, opacity: 1 },
            exit: { scale: 0.8, opacity: 0 },
            onClick: (e) => e.stopPropagation(),
            className: 'bg-white rounded-2xl p-6 w-full max-w-lg',
          }}
        >
          <h3 className="text-2xl font-bold text-gray-800 mb-6">Send Notification</h3>

          <div className="space-y-4">
            <FormField
              label={<>Select Event</>}
              labelProps={{ className: 'block text-sm font-medium text-gray-700 mb-2' }}
            >
              <select
                value={selectedEventId || ''}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="" disabled>
                  Select an event
                </option>
                {events.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.title}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              label={<>Message</>}
              labelProps={{ className: 'block text-sm font-medium text-gray-700 mb-2' }}
            >
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="What's the update?"
                rows={4}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </FormField>

            <div className="flex space-x-4 pt-4">
              <motion.button
                onClick={() => {
                  setIsNotificationModalOpen(false);
                  setMessage('');
                  setSelectedEventId('');
                }}
                className="flex-1 px-6 py-3 bg-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-400 transition-colors"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                Cancel
              </motion.button>
              <motion.button
                onClick={handleSendNotification}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-teal-500 to-cyan-500 text-white rounded-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                Send Notification
              </motion.button>
            </div>
          </div>
        </Modal>
      )}
    </AnimatePresence>
  );
}
