'use client';
import { useTabActive } from '../shared/RetainedTabs';

import { FormField } from '../shared/FormField';
import { StatCard } from '../shared/StatCard';
import { confirmAction } from '../shared/ConfirmDialog';

import { motion } from 'framer-motion';
import { User } from 'lucide-react';
import { apiFetch, API_BASE } from '../../../lib/api/http';
import { useDashboard } from './context';

export default function ProfileTab() {
  const {
    containerVariants,
    itemVariants,
    student,
    subscriptions,
    rsvps,
    certificates,
    activityStatus,
    updateName,
    setUpdateName,
    updatePic,
    setUpdatePic,
    setStudent,
    showSuccessToast,
    showErrorToast,
  } = useDashboard();
  const updateStudent = async () => {
    try {
      const res = await apiFetch(`${API_BASE}/api/student/me`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: updateName, profile_pic: updatePic }),
      });
      const data = await res.json();
      setStudent(data);
      showSuccessToast('Profile updated successfully!');
    } catch (err) {
      console.error('Failed to update student:', err);
      showErrorToast('Failed to update profile');
    }
  };

  const deleteStudent = async () => {
    if (
      !confirmAction('Are you sure you want to delete your account? This action cannot be undone.')
    ) {
      return;
    }

    try {
      const res = await apiFetch(`${API_BASE}/api/student/me`, {
        method: 'DELETE',
      });
      const data = await res.json();
      showSuccessToast(data.message);
    } catch (err) {
      console.error('Failed to delete student:', err);
      showErrorToast('Failed to delete account');
    }
  };

  const renderProfile = () => (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-8"
    >
      <motion.div
        variants={itemVariants}
        className="bg-white rounded-3xl p-8 shadow-2xl border border-gray-100"
      >
        <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center">
          <User className="w-8 h-8 text-purple-500 mr-3" />
          My Profile
        </h2>

        {student && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-6">
              <div className="flex items-center space-x-6">
                <motion.img
                  src={student.profile_pic || '/placeholder.svg'}
                  alt="Profile"
                  className="w-24 h-24 rounded-full object-cover border-4 border-purple-200 shadow-lg"
                  whileHover={{ scale: 1.1 }}
                  transition={{ duration: 0.3 }}
                />
                <div>
                  <h3 className="text-2xl font-bold text-gray-800">{student.name}</h3>
                  <p className="text-gray-600">{student.email}</p>
                  <p className="text-sm text-gray-500">ID: {student.university_id}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {[
                  {
                    label: 'Club Subscriptions',
                    value: subscriptions.length,
                    color: 'text-blue-600',
                  },
                  { label: 'Event RSVPs', value: rsvps.length, color: 'text-green-600' },
                  { label: 'Certificates', value: certificates.length, color: 'text-yellow-600' },
                  {
                    label: 'Activity Status',
                    value: activityStatus,
                    color: activityStatus === 'Active' ? 'text-green-600' : 'text-gray-600',
                  },
                ].map((stat, index) => (
                  <StatCard
                    key={stat.label}
                    variants={itemVariants}
                    className="bg-gray-50 rounded-xl p-4 text-center"
                  >
                    <p className="text-sm text-gray-600 mb-1">{stat.label}</p>
                    <p className={`text-xl font-bold ${stat.color}`}>{stat.value}</p>
                  </StatCard>
                ))}
              </div>
            </div>

            <div className="space-y-6">
              <FormField
                label={<>Update Name</>}
                labelProps={{ className: 'block text-sm font-semibold text-gray-700 mb-2' }}
              >
                <input
                  value={updateName}
                  onChange={(e) => setUpdateName(e.target.value)}
                  placeholder="Enter new name"
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all duration-300"
                />
              </FormField>

              <FormField
                label={<>Profile Picture URL</>}
                labelProps={{ className: 'block text-sm font-semibold text-gray-700 mb-2' }}
              >
                <input
                  value={updatePic}
                  onChange={(e) => setUpdatePic(e.target.value)}
                  placeholder="Enter new profile picture URL"
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all duration-300"
                />
              </FormField>

              <div className="flex space-x-4">
                <motion.button
                  onClick={updateStudent}
                  className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  Update Profile
                </motion.button>

                <motion.button
                  onClick={deleteStudent}
                  className="bg-gradient-to-r from-red-500 to-red-600 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  Delete Account
                </motion.button>
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
  const active = useTabActive();
  if (!active) return null;
  return renderProfile();
}
