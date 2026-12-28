'use client';
import { useTabActive } from '../shared/RetainedTabs';

import { FormField } from '../shared/FormField';
import { StatCard } from '../shared/StatCard';
import { confirmAction } from '../shared/ConfirmDialog';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Camera, User } from 'lucide-react';
import { apiFetch, API_BASE } from '../../../lib/api/http';
import { studentApi, readError } from '../../../lib/api/student';
import { useDashboard } from './context';

const inputClass =
  'w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all duration-300';
const labelProps = { className: 'block text-sm font-semibold text-gray-700 mb-2' };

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
  const [details, setDetails] = useState({ roll_number: '', year: '', program: '', phone: '' });
  const [uploading, setUploading] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!student) return;
    setDetails({
      roll_number: student.roll_number || '',
      year: student.year ? String(student.year) : '',
      program: student.program || '',
      phone: student.phone || '',
    });
  }, [student]);

  const uploadPhoto = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    const res = await studentApi.uploadPhoto(file);
    setUploading(false);
    if (photoInput.current) photoInput.current.value = '';
    if (!res.ok) return showErrorToast((await readError(res, 'Upload failed')).message);
    const data = await res.json();
    setStudent(data);
    setUpdatePic(data.profile_pic || '');
    showSuccessToast('Profile photo updated!');
  };

  const updateStudent = async () => {
    try {
      const res = await apiFetch(`${API_BASE}/api/student/me`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: updateName,
          profile_pic: updatePic,
          roll_number: details.roll_number,
          year: details.year ? Number(details.year) : null,
          program: details.program,
          phone: details.phone,
        }),
      });
      // The old handler stored any response here, so an error (or the old
      // { message } reply) replaced the whole profile on screen.
      if (!res.ok) return showErrorToast((await readError(res, 'Failed to update profile')).message);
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
      if (!res.ok) return showErrorToast(data?.error || 'Failed to delete account');
      showSuccessToast(data.message);
      window.location.href = '/';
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
                <button
                  type="button"
                  onClick={() => photoInput.current?.click()}
                  className="relative group rounded-full"
                  aria-label="Upload profile photo"
                >
                  <motion.img
                    src={student.profile_pic || '/placeholder.svg'}
                    alt="Profile"
                    className="w-24 h-24 rounded-full object-cover border-4 border-purple-200 shadow-lg"
                    whileHover={{ scale: 1.1 }}
                    transition={{ duration: 0.3 }}
                  />
                  <span className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                    <Camera className={`w-6 h-6 text-white ${uploading ? 'animate-pulse' : ''}`} />
                  </span>
                </button>
                <input
                  ref={photoInput}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => uploadPhoto(e.target.files?.[0])}
                />
                <div>
                  <h3 className="text-2xl font-bold text-gray-800">{student.name}</h3>
                  <p className="text-gray-600">{student.email}</p>
                  <p className="text-sm text-gray-500">
                    {[student.roll_number, student.program, student.year && `Year ${student.year}`]
                      .filter(Boolean)
                      .join(' · ') || 'Add your roll number and programme'}
                  </p>
                  {student.university_name && <p className="text-sm text-gray-500">{student.university_name}</p>}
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

              <div className="grid grid-cols-2 gap-4">
                <FormField label={<>Roll Number</>} labelProps={labelProps}>
                  <input
                    value={details.roll_number}
                    onChange={(e) => setDetails({ ...details, roll_number: e.target.value })}
                    placeholder="e.g. AU2240123"
                    className={`${inputClass} uppercase placeholder:normal-case`}
                  />
                </FormField>
                <FormField label={<>Year</>} labelProps={labelProps}>
                  <select
                    value={details.year}
                    onChange={(e) => setDetails({ ...details, year: e.target.value })}
                    className={inputClass}
                  >
                    <option value="">Select year</option>
                    {[1, 2, 3, 4, 5, 6].map((y) => (
                      <option key={y} value={y}>
                        Year {y}
                      </option>
                    ))}
                  </select>
                </FormField>
              </div>

              <FormField label={<>Programme</>} labelProps={labelProps}>
                <input
                  value={details.program}
                  onChange={(e) => setDetails({ ...details, program: e.target.value })}
                  placeholder="e.g. B.Tech CSE"
                  className={inputClass}
                />
              </FormField>

              <FormField label={<>Phone</>} labelProps={labelProps}>
                <input
                  value={details.phone}
                  onChange={(e) => setDetails({ ...details, phone: e.target.value })}
                  placeholder="Optional"
                  inputMode="tel"
                  className={inputClass}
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
