'use client';

import { Modal } from '../shared/Modal';
import { FormField } from '../shared/FormField';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import type { User as ClubMember } from './types';
import { apiFetch, API_BASE } from '../../../lib/api/http';
import { useDashboard } from './context';

export default function CertificateModal() {
  const {
    isCertModalOpen,
    setIsCertModalOpen,
    selectedEventId,
    setSelectedEventId,
    events,
    searchQuery,
    setSearchQuery,
    matchingUsers,
    setMatchingUsers,
    showErrorToast,
    clubId,
    showSuccessToast,
    fetchData,
  } = useDashboard();
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);

  const [selectedUsers, setSelectedUsers] = useState<ClubMember[]>([]);

  const [customHtml, setCustomHtml] = useState('');

  const handleGenerateCertificates = async () => {
    if (!selectedEventId || selectedUserIds.length === 0) {
      showErrorToast('Please select an event and recipients');
      return;
    }

    try {
      const res = await apiFetch(`${API_BASE}/api/clubs/${clubId}/certificates/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: selectedEventId,
          userIds: selectedUserIds,
          customHtml: customHtml,
        }),
      });

      if (res.ok) {
        showSuccessToast('Certificates generated successfully');
        fetchData();
        setIsCertModalOpen(false);
        setSelectedEventId('');
        setSelectedUserIds([]);
        setSelectedUsers([]);
        setCustomHtml('');
      } else {
        showErrorToast('Failed to generate certificates');
      }
    } catch (error) {
      console.error('Error generating certificates:', error);
      showErrorToast('Failed to generate certificates');
    }
  };
  return (
    <AnimatePresence>
      {isCertModalOpen && (
        <Modal
          backdrop={{
            initial: { opacity: 0 },
            animate: { opacity: 1 },
            exit: { opacity: 0 },
            className:
              'fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4',
            onClick: () => setIsCertModalOpen(false),
          }}
          panel={{
            initial: { scale: 0.8, opacity: 0 },
            animate: { scale: 1, opacity: 1 },
            exit: { scale: 0.8, opacity: 0 },
            onClick: (e) => e.stopPropagation(),
            className: 'bg-white rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto',
          }}
        >
          <h3 className="text-2xl font-bold text-gray-800 mb-6">Generate Certificates</h3>

          <div className="space-y-4">
            <FormField
              label={<>Select Event</>}
              labelProps={{ className: 'block text-sm font-medium text-gray-700 mb-2' }}
            >
              <select
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">-- Choose an event --</option>
                {events.map((event) => (
                  <option key={event.id} value={event.id}>
                    {event.title}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              label={<>Select Recipients</>}
              labelProps={{ className: 'block text-sm font-medium text-gray-700 mb-2' }}
            >
              <input
                type="text"
                placeholder="Type email to search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />

              {searchQuery && matchingUsers.length > 0 && (
                <div className="mt-2 max-h-40 overflow-y-auto border border-gray-200 rounded-lg">
                  {matchingUsers
                    .filter((user) => !selectedUserIds.includes(user.id))
                    .map((user) => (
                      <div
                        key={user.id}
                        onClick={() => {
                          setSelectedUserIds((prev) => [...prev, user.id]);
                          setSelectedUsers((prev) => [...prev, user]);
                          setSearchQuery('');
                          setMatchingUsers([]);
                        }}
                        className="p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-0"
                      >
                        <p className="font-medium text-gray-800">{user.name}</p>
                        <p className="text-sm text-gray-600">{user.email}</p>
                      </div>
                    ))}
                </div>
              )}
            </FormField>

            {selectedUsers.length > 0 && (
              <FormField
                label={<>Selected Recipients</>}
                labelProps={{ className: 'block text-sm font-medium text-gray-700 mb-2' }}
              >
                <div className="space-y-2 max-h-32 overflow-y-auto">
                  {selectedUsers.map((user) => (
                    <div
                      key={user.id}
                      className="flex items-center justify-between bg-gray-50 p-3 rounded-lg"
                    >
                      <span className="text-sm text-gray-800">
                        {user.name} ({user.email})
                      </span>
                      <motion.button
                        onClick={() => {
                          setSelectedUserIds(selectedUserIds.filter((id) => id !== user.id));
                          setSelectedUsers(selectedUsers.filter((u) => u.id !== user.id));
                        }}
                        className="text-red-500 hover:text-red-700 transition-colors"
                        whileHover={{ scale: 1.1 }}
                      >
                        <X className="w-4 h-4" />
                      </motion.button>
                    </div>
                  ))}
                </div>
              </FormField>
            )}

            <FormField
              label={<>Custom Certificate HTML (Required)</>}
              labelProps={{ className: 'block text-sm font-medium text-gray-700 mb-2' }}
            >
              <textarea
                rows={6}
                placeholder="<html>...</html>"
                value={customHtml}
                onChange={(e) => setCustomHtml(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
              />
            </FormField>

            <div className="flex space-x-4 pt-4">
              <motion.button
                onClick={() => {
                  setIsCertModalOpen(false);
                  setSelectedEventId('');
                  setSelectedUserIds([]);
                  setSelectedUsers([]);
                  setCustomHtml('');
                }}
                className="flex-1 px-6 py-3 bg-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-400 transition-colors"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                Cancel
              </motion.button>
              <motion.button
                onClick={handleGenerateCertificates}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                Generate Certificates
              </motion.button>
            </div>
          </div>
        </Modal>
      )}
    </AnimatePresence>
  );
}
