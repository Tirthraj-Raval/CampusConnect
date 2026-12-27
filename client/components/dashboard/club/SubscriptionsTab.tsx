'use client';
import { useTabActive } from '../shared/RetainedTabs';

import { DataTable } from '../shared/DataTable';

import { motion } from 'framer-motion';
import { Send } from 'lucide-react';
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from 'recharts';
import { useDashboard } from './context';

export default function SubscriptionsTab() {
  const {
    containerVariants,
    setIsNotificationModalOpen,
    itemVariants,
    subscriptions,
    analytics,
    formatDate,
  } = useDashboard();
  const renderSubscriptions = () => (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-800">Club Subscriptions</h2>
        <motion.button
          onClick={() => setIsNotificationModalOpen(true)}
          className="px-6 py-3 bg-gradient-to-r from-teal-500 to-cyan-500 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <Send className="w-5 h-5 mr-2 inline" />
          Send Notification
        </motion.button>
      </div>

      {/* Subscription Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <motion.div
          variants={itemVariants}
          className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100"
        >
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Subscription Stats</h3>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-600">Total Subscribers:</span>
              <span className="font-bold text-gray-800">{subscriptions.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Active Subscribers:</span>
              <span className="font-bold text-green-600">
                {subscriptions.filter((s) => s.status === 'active').length}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Unsubscribed:</span>
              <span className="font-bold text-red-600">
                {subscriptions.filter((s) => s.status === 'unsubscribed').length}
              </span>
            </div>
          </div>
        </motion.div>

        {/* Subscriber Growth Chart */}
        <motion.div
          variants={itemVariants}
          className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100"
        >
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Subscriber Growth</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={analytics?.subscriber_growth || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" stroke="#6b7280" />
              <YAxis stroke="#6b7280" />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '12px',
                  boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                }}
              />
              <Line
                type="monotone"
                dataKey="count"
                stroke="#14B8A6"
                strokeWidth={3}
                dot={{ fill: '#14B8A6', strokeWidth: 2, r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* Subscribers List */}
      <motion.div
        variants={itemVariants}
        className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden"
      >
        <div className="overflow-x-auto">
          <DataTable className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">
                  Subscriber
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">
                  Subscribed Since
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {subscriptions.map((sub) => (
                <tr key={sub.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <div>
                      <p className="font-semibold text-gray-800">
                        {sub.user_name || 'Unknown User'}
                      </p>
                      <p className="text-sm text-gray-600">{sub.user_email}</p>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {formatDate(sub.subscribed_at)}
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`px-3 py-1 rounded-lg text-sm font-medium ${
                        sub.status === 'active'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {sub.status.charAt(0).toUpperCase() + sub.status.slice(1)}
                    </span>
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
  return renderSubscriptions();
}
