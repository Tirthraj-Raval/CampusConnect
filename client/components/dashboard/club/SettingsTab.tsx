'use client';
import { useTabActive } from '../shared/RetainedTabs';

import { FormField } from '../shared/FormField';
import { confirmAction } from '../shared/ConfirmDialog';

import { useState } from 'react';
import { motion } from 'framer-motion';
import SafeHtml from '../../SafeHtml';
import { apiFetch, API_BASE } from '../../../lib/api/http';
import { useDashboard } from './context';

export default function SettingsTab() {
  const {
    containerVariants,
    itemVariants,
    events,
    committee,
    subscriptions,
    certificates,
    clubSettings,
    setClubSettings,
    logout,
    clubId,
    showSuccessToast,
    fetchData,
    showErrorToast,
  } = useDashboard();
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);

  const handleUpdateClubSettings = async () => {
    try {
      const res = await apiFetch(`${API_BASE}/api/club/${clubId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(clubSettings),
      });

      if (res.ok) {
        showSuccessToast('Club settings updated successfully');
        fetchData();
        setIsSettingsModalOpen(false);
      } else {
        showErrorToast('Failed to update club settings');
      }
    } catch (error) {
      console.error('Error updating club settings:', error);
      showErrorToast('Failed to update club settings');
    }
  };

  const handleDeleteClub = async () => {
    if (!confirmAction('Are you sure you want to delete this club? This action cannot be undone.'))
      return;

    try {
      const res = await apiFetch(`${API_BASE}/api/club/${clubId}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        showSuccessToast('Club deleted successfully');
        window.location.href = '/';
      } else {
        showErrorToast('Failed to delete club');
      }
    } catch (error) {
      console.error('Error deleting club:', error);
      showErrorToast('Failed to delete club');
    }
  };

  const renderSettings = () => (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      <h2 className="text-2xl font-bold text-gray-800">Club Settings</h2>

      {/* Club Stats */}
      <motion.div
        variants={itemVariants}
        className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100"
      >
        <h3 className="text-xl font-bold text-gray-800 mb-6">Club Statistics</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-blue-500">{events.length}</p>
            <p className="text-sm text-gray-600">Total Events</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-green-500">{committee.length}</p>
            <p className="text-sm text-gray-600">Committee Members</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-purple-500">
              {subscriptions.filter((s) => s.status === 'active').length}
            </p>
            <p className="text-sm text-gray-600">Active Subscribers</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-yellow-500">{certificates.length}</p>
            <p className="text-sm text-gray-600">Certificates Issued</p>
          </div>
        </div>
      </motion.div>

      {/* Club Information */}
      <motion.div
        variants={itemVariants}
        className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100"
      >
        <h3 className="text-xl font-bold text-gray-800 mb-6">Club Information</h3>
        <div className="space-y-4">
          <FormField
            label={<>Club Name</>}
            labelProps={{ className: 'block text-sm font-medium text-gray-700 mb-2' }}
          >
            <input
              type="text"
              value={clubSettings.name}
              onChange={(e) => setClubSettings({ ...clubSettings, name: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </FormField>

          <FormField
            label={<>Description</>}
            labelProps={{ className: 'block text-sm font-medium text-gray-700 mb-2' }}
          >
            <textarea
              value={clubSettings.description}
              onChange={(e) => setClubSettings({ ...clubSettings, description: e.target.value })}
              rows={4}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </FormField>

          <FormField
            label={<>Logo URL</>}
            labelProps={{ className: 'block text-sm font-medium text-gray-700 mb-2' }}
          >
            <input
              type="url"
              value={clubSettings.logo_url}
              onChange={(e) => setClubSettings({ ...clubSettings, logo_url: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </FormField>

          <FormField
            label={<>About (HTML)</>}
            labelProps={{ className: 'block text-sm font-medium text-gray-700 mb-2' }}
          >
            <textarea
              value={clubSettings.about_html}
              onChange={(e) => setClubSettings({ ...clubSettings, about_html: e.target.value })}
              rows={6}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
            />
            <div className="mt-4 p-4 border border-gray-300 rounded-lg bg-gray-50">
              <h4 className="text-sm font-medium text-gray-700 mb-2">Preview:</h4>
              <SafeHtml className="prose max-w-none" html={clubSettings.about_html} />
            </div>
          </FormField>

          <motion.button
            onClick={handleUpdateClubSettings}
            className="px-6 py-3 bg-gradient-to-r from-blue-500 to-indigo-500 text-white rounded-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            Save Changes
          </motion.button>
        </div>
      </motion.div>

      {/* Account Actions */}
      <motion.div
        variants={itemVariants}
        className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100"
      >
        <h3 className="text-xl font-bold text-gray-800 mb-6">Account Actions</h3>
        <div className="space-y-4">
          <motion.button
            onClick={logout}
            className="w-full px-6 py-3 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            Logout
          </motion.button>
        </div>
      </motion.div>

      {/* Danger Zone */}
      <motion.div
        variants={itemVariants}
        className="bg-red-50 border border-red-200 rounded-2xl p-6 shadow-lg"
      >
        <h3 className="text-xl font-bold text-red-800 mb-4">Danger Zone</h3>
        <p className="text-red-700 mb-4">
          Once you delete your club, there is no going back. Please be certain.
        </p>
        <motion.button
          onClick={handleDeleteClub}
          className="px-6 py-3 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          Delete Club
        </motion.button>
      </motion.div>
    </motion.div>
  );
  const active = useTabActive();
  if (!active) return null;
  return renderSettings();
}
