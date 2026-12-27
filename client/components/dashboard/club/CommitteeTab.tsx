'use client';
import { useTabActive } from '../shared/RetainedTabs';

import { DataTable } from '../shared/DataTable';
import { confirmAction } from '../shared/ConfirmDialog';

import { motion } from 'framer-motion';
import { Edit, Trash2, UserPlus, Shield, Crown } from 'lucide-react';
import { apiFetch, API_BASE } from '../../../lib/api/http';
import { useDashboard } from './context';

export default function CommitteeTab() {
  const {
    containerVariants,
    setIsMemberModalOpen,
    setIsEditingCommitteeMember,
    setSelectedCommitteeMember,
    setSearchTerm,
    itemVariants,
    committee,
    formatDate,
    getTimeSince,
    clubId,
    showSuccessToast,
    fetchData,
    showErrorToast,
  } = useDashboard();
  const handleRemoveCommitteeMember = async (userId: string) => {
    if (!confirmAction('Are you sure you want to remove this committee member?')) return;

    try {
      const res = await apiFetch(`${API_BASE}/api/clubs/${clubId}/committee/${userId}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        showSuccessToast('Committee member removed successfully');
        fetchData();
      } else {
        showErrorToast('Failed to remove committee member');
      }
    } catch (error) {
      console.error('Error removing committee member:', error);
      showErrorToast('Failed to remove committee member');
    }
  };

  const renderCommittee = () => (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-800">Committee Management</h2>
        <motion.button
          onClick={() => {
            setIsMemberModalOpen(true);
            setIsEditingCommitteeMember(false);
            setSelectedCommitteeMember(null);
            setSearchTerm('');
          }}
          className="px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <UserPlus className="w-5 h-5 mr-2 inline" />
          Add Member
        </motion.button>
      </div>

      <motion.div
        variants={itemVariants}
        className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden"
      >
        <div className="overflow-x-auto">
          <DataTable className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Member</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Role</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Joined</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">
                  Last Active
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {committee.map((member) => (
                <tr key={member.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-3">
                      <img
                        src={member.profile_pic}
                        alt={member.name}
                        className="w-10 h-10 rounded-full object-cover border-2 border-gray-200"
                      />
                      <div>
                        <p className="font-semibold text-gray-800">{member.name}</p>
                        <p className="text-sm text-gray-600">{member.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`px-3 py-1 rounded-lg text-sm font-medium ${
                        member.role === 'secretary'
                          ? 'bg-purple-100 text-purple-700'
                          : member.role === 'editor'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {member.role === 'secretary' && <Crown className="w-4 h-4 inline mr-1" />}
                      {member.role === 'editor' && <Shield className="w-4 h-4 inline mr-1" />}
                      {member.role}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {member.joined_at ? formatDate(member.joined_at) : 'N/A'}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {member.last_active ? getTimeSince(member.last_active) : 'N/A'}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex space-x-2">
                      <motion.button
                        onClick={() => {
                          setSelectedCommitteeMember(member);
                          setIsMemberModalOpen(true);
                          setIsEditingCommitteeMember(true);
                          setSearchTerm(`${member.name} (${member.email})`);
                        }}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        whileHover={{ scale: 1.1 }}
                      >
                        <Edit className="w-4 h-4" />
                      </motion.button>
                      <motion.button
                        onClick={() => handleRemoveCommitteeMember(member.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        whileHover={{ scale: 1.1 }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </motion.button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        </div>
      </motion.div>
    </motion.div>
  );
  const active = useTabActive();
  if (!active) return null;
  return renderCommittee();
}
