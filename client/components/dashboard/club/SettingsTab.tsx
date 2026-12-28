'use client';
import Link from 'next/link';
import { useTabActive } from '../shared/RetainedTabs';

import { FormField } from '../shared/FormField';
import { confirmAction } from '../shared/ConfirmDialog';

import { useState } from 'react';
import { motion } from 'framer-motion';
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
    clubData,
    clubSettings,
    setClubSettings,
    logout,
    clubId,
    showSuccessToast,
    fetchData,
    showErrorToast,
  } = useDashboard();
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);

  // The saved copy, to compare against and to reset to.
  const saved = {
    name: clubData?.name || '',
    description: clubData?.description || '',
    logo_url: clubData?.logo_url || '',
  };
  const infoDirty =
    clubSettings.name !== saved.name ||
    clubSettings.description !== saved.description ||
    clubSettings.logo_url !== saved.logo_url;

  const discardInfo = () => {
    if (!confirmAction('Discard your unsaved changes?')) return;
    setClubSettings({ ...clubSettings, ...saved });
  };

  const handleUpdateClubSettings = async () => {
    try {
      const res = await apiFetch(`${API_BASE}/api/club/${clubId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        // About HTML is edited on its own page (Edit About page below).
        body: JSON.stringify({
          name: clubSettings.name,
          description: clubSettings.description,
          logo_url: clubSettings.logo_url,
        }),
      });

      if (res.ok) {
        showSuccessToast('Club settings updated successfully');
        fetchData();
        setIsSettingsModalOpen(false);
      } else {
        const data = await res.json().catch(() => null);
        showErrorToast(data?.error || 'Failed to update club settings');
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

          <div className="flex flex-wrap items-center justify-between gap-3 p-4 border border-gray-200 rounded-lg bg-gray-50">
            <div>
              <p className="text-sm font-medium text-gray-700">About page</p>
              <p className="text-xs text-gray-500">
                {clubSettings.about_html ? 'Written.' : 'Not written yet.'} Styled HTML with a guide, starter example
                and live preview.
              </p>
            </div>
            <Link
              href="/onboarding/club?step=about"
              className="px-4 py-2 rounded-lg bg-white border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-100"
            >
              Edit About page
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <motion.button
              onClick={handleUpdateClubSettings}
              disabled={!infoDirty}
              className="px-6 py-3 bg-gradient-to-r from-blue-500 to-indigo-500 text-white rounded-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50 disabled:shadow-none"
              whileHover={infoDirty ? { scale: 1.05 } : undefined}
              whileTap={infoDirty ? { scale: 0.95 } : undefined}
            >
              Save Changes
            </motion.button>
            <button
              type="button"
              onClick={discardInfo}
              disabled={!infoDirty}
              className="px-6 py-3 rounded-lg font-semibold text-gray-600 border border-gray-300 hover:bg-gray-50 disabled:opacity-50"
            >
              Discard changes
            </button>
            {infoDirty && <span className="text-sm font-semibold text-amber-600">Unsaved changes</span>}
          </div>
        </div>
      </motion.div>

      {/* Account Actions */}
      <motion.div
        variants={itemVariants}
        className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100"
      >
        <h3 className="text-xl font-bold text-gray-800 mb-6">Account Actions</h3>
        <div className="space-y-4">
          <Link
            href="/onboarding/club"
            className="block w-full text-center px-6 py-3 bg-gradient-to-r from-emerald-500 to-sky-500 text-white rounded-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
          >
            Edit club profile (logo, About page, committee, social links)
          </Link>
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
