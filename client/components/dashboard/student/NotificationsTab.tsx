'use client';
import { useTabActive } from '../shared/RetainedTabs';

import { EmptyState } from '../shared/EmptyState';

import { motion } from 'framer-motion';
import { Bell, CheckCircle, AlertCircle } from 'lucide-react';
import { apiFetch, API_BASE } from '../../../lib/api/http';
import { useDashboard } from './context';

export default function NotificationsTab() {
  const {
    containerVariants,
    itemVariants,
    notifications,
    setNotifications,
    showSuccessToast,
    showErrorToast,
  } = useDashboard();
  const markAsRead = async (notificationId: number, clubId: string) => {
    try {
      const res = await apiFetch(`${API_BASE}/api/student/notifications/${notificationId}/read`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ clubId }),
      });

      if (res.ok) {
        setNotifications((prev) =>
          prev.map((n) =>
            n.id === notificationId ? { ...n, read_at: new Date().toISOString() } : n,
          ),
        );
        showSuccessToast('Notification marked as read');
      } else {
        showErrorToast('Failed to mark notification as read');
      }
    } catch (err) {
      console.error('Error in markAsRead:', err);
      showErrorToast('Error marking notification as read');
    }
  };

  const renderNotifications = () => (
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
          <Bell className="w-8 h-8 text-rose-500 mr-3" />
          Notifications Center
        </h2>

        {notifications.length === 0 ? (
          <EmptyState className="text-center py-12">
            <Bell className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">No notifications yet</p>
            <p className="text-gray-400 text-sm mt-2">
              You'll see notifications for events and club updates here
            </p>
          </EmptyState>
        ) : (
          <div className="space-y-4">
            {notifications.map((notification, index) => (
              <motion.div
                key={notification.id}
                variants={itemVariants}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: index * 0.1 }}
                className={`${
                  notification.read_at ? 'bg-gray-50 border-gray-200' : 'bg-rose-50 border-rose-200'
                } rounded-2xl p-6 border transition-all duration-300 hover:shadow-lg cursor-pointer`}
                onClick={() => markAsRead(notification.id, notification.club_id)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-4">
                    <motion.div
                      className={`w-12 h-12 ${
                        notification.read_at ? 'bg-gray-200' : 'bg-rose-200'
                      } rounded-xl flex items-center justify-center shadow-md`}
                      whileHover={{ scale: 1.1 }}
                      transition={{ duration: 0.3 }}
                    >
                      <Bell
                        className={`w-6 h-6 ${
                          notification.read_at ? 'text-gray-500' : 'text-rose-500'
                        }`}
                      />
                    </motion.div>
                    <div className="flex-1">
                      <h3 className="font-bold text-gray-800 mb-1">{notification.event_title}</h3>
                      <p className="text-gray-600 mb-2">{notification.message}</p>
                      <div className="flex items-center space-x-4 text-xs text-gray-500">
                        <span>Event ID: {notification.event_id}</span>
                        <span>Club ID: {notification.club_id}</span>
                        <span>{new Date(notification.notify_at).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    {notification.read_at ? (
                      <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full flex items-center">
                        <CheckCircle className="w-3 h-3 mr-1" />
                        Read
                      </span>
                    ) : (
                      <span className="text-xs text-rose-600 bg-rose-100 px-2 py-1 rounded-full flex items-center">
                        <AlertCircle className="w-3 h-3 mr-1" />
                        Unread
                      </span>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </motion.div>
  );
  const active = useTabActive();
  if (!active) return null;
  return renderNotifications();
}
