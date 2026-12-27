'use client';
import dynamic from 'next/dynamic';
import { DeferredPanel } from '../shared/DeferredPanel';
import { useNavigation, useNavigationActions } from '../shared/Navigation';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { preloadAfterPaint } from '../shared/preload';
import {
  Bell,
  User,
  Calendar,
  Award,
  Search,
  Users,
  Bookmark,
  Home,
  BarChart3,
  Menu,
  X,
  ChevronDown,
} from 'lucide-react';
import { apiFetch, API_BASE } from '../../../lib/api/http';
import { useDashboard } from './context';
import DashboardTabs from './DashboardTabs';
import FloatingNotifications from './FloatingNotifications';
import NotificationCount from './NotificationCount';
const EventDetailsModal = dynamic(() => import('./EventDetailsModal'));
const ClubDetailsModal = dynamic(() => import('./ClubDetailsModal'));
import ToastNotifications from './ToastNotifications';
import SidebarOverlay from './SidebarOverlay';
export default function DashboardShell() {
  const { sidebarOpen, activeSection } = useNavigation();
  const { setSidebarOpen, setActiveSection } = useNavigationActions();

  const {
    itemVariants,
    getStats,
    student,
    activityStatus,
    showSuccessToast,
    showErrorToast,
    showEventDetails,
  } = useDashboard();
  const [logoutOpen, setLogoutOpen] = useState(false);

  useEffect(
    () =>
      preloadAfterPaint([() => import('./EventDetailsModal'), () => import('./ClubDetailsModal')]),
    [],
  );

  const sidebarItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Home, color: 'from-emerald-500 to-sky-500' },
    { id: 'profile', label: 'Profile', icon: User, color: 'from-purple-500 to-pink-500' },
    { id: 'events', label: 'Events', icon: Calendar, color: 'from-orange-500 to-red-500' },
    { id: 'clubs', label: 'Clubs', icon: Users, color: 'from-blue-500 to-indigo-500' },
    { id: 'rsvps', label: 'My RSVPs', icon: Bookmark, color: 'from-green-500 to-emerald-500' },
    {
      id: 'certificates',
      label: 'Certificates',
      icon: Award,
      color: 'from-yellow-500 to-orange-500',
    },
    { id: 'analytics', label: 'Analytics', icon: BarChart3, color: 'from-teal-500 to-cyan-500' },
    { id: 'notifications', label: 'Notifications', icon: Bell, color: 'from-rose-500 to-pink-500' },
    { id: 'search', label: 'Search', icon: Search, color: 'from-violet-500 to-purple-500' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
      {/* Sidebar */}
      <motion.div
        initial={{ x: -300 }}
        animate={{ x: sidebarOpen ? 0 : -300 }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
        className="fixed left-0 top-0 h-full w-80 bg-white/90 backdrop-blur-xl border-r border-gray-200 shadow-2xl z-40"
      >
        <div className="p-6">
          <div className="flex items-center justify-between mb-8">
            <motion.div className="flex items-center space-x-3" whileHover={{ scale: 1.05 }}>
              <div className="w-12 h-12 bg-gradient-to-r from-emerald-500 to-sky-500 rounded-xl flex items-center justify-center shadow-lg">
                <span className="text-white font-bold text-xl">CC</span>
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-800">Campus Connect</h1>
                <p className="text-sm text-gray-600">Student Portal</p>
              </div>
            </motion.div>

            <motion.button
              onClick={() => setSidebarOpen(false)}
              className="w-8 h-8 bg-gray-100 hover:bg-gray-200 rounded-lg flex items-center justify-center transition-colors lg:hidden"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
            >
              <X className="w-4 h-4 text-gray-600" />
            </motion.button>
          </div>

          <nav className="space-y-2">
            {sidebarItems.map((item, index) => (
              <motion.button
                key={item.id}
                onClick={() => setActiveSection(item.id)}
                className={`w-full flex items-center space-x-4 px-4 py-3 rounded-xl transition-all duration-300 ${
                  activeSection === item.id
                    ? 'bg-gradient-to-r from-white to-gray-50 shadow-lg border border-gray-200'
                    : 'hover:bg-gray-50'
                }`}
                variants={itemVariants}
                initial="hidden"
                animate="visible"
                transition={{ delay: index * 0.1 }}
                whileHover={{ x: 4 }}
              >
                <motion.div
                  className={`w-10 h-10 bg-gradient-to-r ${item.color} rounded-lg flex items-center justify-center shadow-md`}
                  whileHover={{ rotate: [0, -10, 10, 0] }}
                  transition={{ duration: 0.5 }}
                >
                  <item.icon className="w-5 h-5 text-white" />
                </motion.div>
                <span
                  className={`font-semibold ${
                    activeSection === item.id ? 'text-gray-800' : 'text-gray-600'
                  }`}
                >
                  {item.label}
                </span>
                {item.id === 'notifications' && getStats().unreadNotifications > 0 && (
                  <motion.span
                    className="bg-red-500 text-white text-xs rounded-full px-2 py-1 ml-auto"
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 1, repeat: Infinity }}
                  >
                    {getStats().unreadNotifications}
                  </motion.span>
                )}
              </motion.button>
            ))}
          </nav>
        </div>
      </motion.div>

      {/* Main Content */}
      <div className={`transition-all duration-300 ${sidebarOpen ? 'ml-80' : 'ml-0'}`}>
        {/* Top Bar */}
        <motion.header
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="bg-white/80 backdrop-blur-xl border-b border-gray-200 px-6 py-4 sticky top-0 z-30"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <motion.button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-lg flex items-center justify-center transition-colors"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
              >
                <Menu className="w-5 h-5 text-gray-600" />
              </motion.button>

              <div>
                <h2 className="text-xl font-bold text-gray-800 capitalize">
                  {activeSection === 'rsvps' ? 'My RSVPs' : activeSection}
                </h2>
                <p className="text-sm text-gray-600">
                  {activeSection === 'dashboard' && `Welcome back, ${student?.name || 'Student'}!`}
                  {activeSection === 'profile' && 'Manage your profile information'}
                  {activeSection === 'events' && 'Discover and join events'}
                  {activeSection === 'clubs' && 'Explore clubs and communities'}
                  {activeSection === 'rsvps' && 'Your event registrations'}
                  {activeSection === 'certificates' && 'Your achievements and certificates'}
                  {activeSection === 'analytics' && 'Your activity insights'}
                  {activeSection === 'notifications' && 'Stay updated with notifications'}
                  {activeSection === 'search' && 'Search across the platform'}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <div
                className={`flex items-center space-x-2 px-3 py-2 rounded-full ${
                  activityStatus === 'Active'
                    ? 'bg-green-100 text-green-700'
                    : 'bg-gray-100 text-gray-700'
                }`}
              >
                <motion.div
                  className={`w-2 h-2 rounded-full ${
                    activityStatus === 'Active' ? 'bg-green-500' : 'bg-gray-500'
                  }`}
                  animate={{ scale: [1, 1.3, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                />
                <span className="text-sm font-medium">{activityStatus}</span>
              </div>

              <div className="relative">
                <motion.div
                  className="flex items-center space-x-2 cursor-pointer"
                  whileHover={{ scale: 1.05 }}
                  onClick={() => setLogoutOpen(!logoutOpen)}
                >
                  <img
                    src={student?.profile_pic || '/placeholder.svg'}
                    alt="Profile"
                    className="w-10 h-10 rounded-full object-cover border-2 border-gray-200"
                  />
                  <div className="hidden md:block">
                    <p className="text-sm font-semibold text-gray-800 flex items-center">
                      {student?.name || 'Student'}
                      <ChevronDown className="w-5 h-5 ml-1 text-gray-600" />
                    </p>
                    <p className="text-xs text-gray-600">{student?.email}</p>
                  </div>
                </motion.div>
                {logoutOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-50"
                  >
                    <motion.button
                      onClick={() => {
                        apiFetch(`${API_BASE}/auth/logout`, {
                          method: 'GET',
                        })
                          .then(() => {
                            setLogoutOpen(false);
                            window.location.href = '/';
                            showSuccessToast('Logged out successfully!');
                          })
                          .catch((err) => {
                            console.error('Logout failed:', err);
                            showErrorToast('Failed to logout');
                          });
                      }}
                      className="w-full px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-orange-500 to-yellow-500 hover:from-orange-600 hover:to-yellow-600 rounded-lg shadow-md transition-all duration-300"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      Logout
                    </motion.button>
                  </motion.div>
                )}
              </div>
            </div>
          </div>
        </motion.header>

        {/* Page Content */}
        <main className="p-6">
          <DashboardTabs activeSection={activeSection} />
        </main>
      </div>

      {/* Enhanced Floating Notifications */}
      <FloatingNotifications />

      {/* Additional floating notification */}
      <NotificationCount />

      {/* Event Details Modal */}
      <DeferredPanel active={showEventDetails}>
        <EventDetailsModal />
      </DeferredPanel>

      {/* Club Details Modal */}
      <ClubDetailsModal />

      {/* Toast Notifications */}
      <ToastNotifications />

      {/* Mobile Sidebar Overlay */}
      <SidebarOverlay />
    </div>
  );
}
