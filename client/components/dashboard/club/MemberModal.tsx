'use client';

import { Modal } from '../shared/Modal';
import { FormField } from '../shared/FormField';

import { motion, AnimatePresence } from 'framer-motion';
import { apiFetch, API_BASE } from '../../../lib/api/http';
import { useDashboard } from './context';

export default function MemberModal() {
  const {
    isMemberModalOpen,
    setIsMemberModalOpen,
    setSearchTerm,
    setSuggestions,
    setSelectedCommitteeMember,
    setIsEditingCommitteeMember,
    isEditingCommitteeMember,
    searchTerm,
    suggestions,
    selectedCommitteeMember,
    clubId,
    showSuccessToast,
    fetchData,
    showErrorToast,
  } = useDashboard();
  const handleAddCommitteeMember = async (
    userId: string,
    role: 'member' | 'editor' | 'secretary',
  ) => {
    try {
      console.log('User Id received:', userId);
      const res = await apiFetch(`${API_BASE}/api/clubs/${clubId}/committee`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: userId, role }),
      });

      if (res.ok) {
        showSuccessToast('Committee member added successfully');
        fetchData();
        setIsMemberModalOpen(false);
        setSearchTerm('');
        setSuggestions([]);
        setSelectedCommitteeMember(null);
      } else {
        const error = await res.json();
        showErrorToast(error.message || 'Failed to add committee member');
      }
    } catch (error) {
      console.error('Error adding committee member:', error);
      showErrorToast('Failed to add committee member');
    }
  };

  const handleEditCommitteeMember = async (
    userId: string,
    role: 'member' | 'editor' | 'secretary',
  ) => {
    try {
      const res = await apiFetch(`${API_BASE}/api/clubs/${clubId}/committee/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, role }),
      });

      if (res.ok) {
        showSuccessToast('Committee member updated successfully');
        fetchData();
        setIsMemberModalOpen(false);
        setIsEditingCommitteeMember(false);
        setSelectedCommitteeMember(null);
      } else {
        showErrorToast('Failed to update committee member');
      }
    } catch (error) {
      console.error('Error updating committee member:', error);
      showErrorToast('Failed to update committee member');
    }
  };
  return (
    <AnimatePresence>
      {isMemberModalOpen && (
        <Modal
          backdrop={{
            initial: { opacity: 0 },
            animate: { opacity: 1 },
            exit: { opacity: 0 },
            className:
              'fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4',
            onClick: () => {
              setIsMemberModalOpen(false);
              setSearchTerm('');
              setSuggestions([]);
              setSelectedCommitteeMember(null);
              setIsEditingCommitteeMember(false);
            },
          }}
          panel={{
            initial: { scale: 0.8, opacity: 0 },
            animate: { scale: 1, opacity: 1 },
            exit: { scale: 0.8, opacity: 0 },
            onClick: (e) => e.stopPropagation(),
            className: 'bg-white rounded-2xl p-6 w-full max-w-lg',
          }}
        >
          <h3 className="text-2xl font-bold text-gray-800 mb-6">
            {isEditingCommitteeMember ? 'Edit Committee Member' : 'Add Committee Member'}
          </h3>

          <div className="space-y-4">
            <FormField
              label={<>Search Members</>}
              labelProps={{ className: 'block text-sm font-medium text-gray-700 mb-2' }}
            >
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  if (!isEditingCommitteeMember) {
                    setSelectedCommitteeMember(null);
                  }
                }}
                placeholder="Type name or email..."
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />

              {suggestions.length > 0 && !isEditingCommitteeMember && (
                <div className="mt-2 max-h-40 overflow-y-auto border border-gray-200 rounded-lg">
                  {suggestions.map((user) => (
                    <div
                      key={user.id}
                      onClick={() => {
                        setSelectedCommitteeMember(user);
                        setSearchTerm(`${user.name} (${user.email})`);
                        setSuggestions([]);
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

            <FormField
              label={<>Role</>}
              labelProps={{ className: 'block text-sm font-medium text-gray-700 mb-2' }}
            >
              <select
                value={selectedCommitteeMember?.role || 'member'}
                onChange={(e) => {
                  if (selectedCommitteeMember) {
                    setSelectedCommitteeMember({
                      ...selectedCommitteeMember,
                      role: e.target.value as 'member' | 'editor' | 'secretary',
                    });
                  }
                }}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="member">Member</option>
                <option value="editor">Editor</option>
                <option value="secretary">Secretary</option>
              </select>
            </FormField>

            {selectedCommitteeMember && (
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-medium text-gray-800">{selectedCommitteeMember.name}</h4>
                <p className="text-sm text-gray-600">{selectedCommitteeMember.email}</p>
              </div>
            )}

            <div className="flex space-x-4 pt-4">
              <motion.button
                onClick={() => {
                  setIsMemberModalOpen(false);
                  setSearchTerm('');
                  setSuggestions([]);
                  setSelectedCommitteeMember(null);
                  setIsEditingCommitteeMember(false);
                }}
                className="flex-1 px-6 py-3 bg-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-400 transition-colors"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                Cancel
              </motion.button>
              <motion.button
                onClick={() => {
                  if (selectedCommitteeMember) {
                    if (isEditingCommitteeMember) {
                      handleEditCommitteeMember(
                        selectedCommitteeMember.id,
                        selectedCommitteeMember.role || 'member',
                      );
                    } else {
                      handleAddCommitteeMember(
                        selectedCommitteeMember.id,
                        selectedCommitteeMember.role || 'member',
                      );
                    }
                  }
                }}
                disabled={!selectedCommitteeMember}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                whileHover={{ scale: selectedCommitteeMember ? 1.02 : 1 }}
                whileTap={{ scale: selectedCommitteeMember ? 0.98 : 1 }}
              >
                {isEditingCommitteeMember ? 'Update Member' : 'Add Member'}
              </motion.button>
            </div>
          </div>
        </Modal>
      )}
    </AnimatePresence>
  );
}
