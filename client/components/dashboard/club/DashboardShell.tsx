'use client';
import dynamic from 'next/dynamic';
import { DeferredPanel } from '../shared/DeferredPanel';
import { useNavigation, useNavigationActions } from '../shared/Navigation';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { preloadAfterPaint } from '../shared/preload';
import {
  Bell,
  Calendar,
  Award,
  Settings,
  Users,
  MessageSquare,
  Bookmark,
  Home,
  BarChart3,
  Menu,
  X,
  History,
  ClipboardCheck,
} from 'lucide-react';
import { useDashboard } from './context';
import DashboardTabs from './DashboardTabs';
import SetupBanner from './SetupBanner';
import FloatingNotifications from './FloatingNotifications';
import ToastNotifications from './ToastNotifications';
const EventModal = dynamic(() => import('./EventModal'));
const CertificateModal = dynamic(() => import('./CertificateModal'));
const NotificationModal = dynamic(() => import('./NotificationModal'));
import SidebarOverlay from './SidebarOverlay';
export default function DashboardShell() {
  const { sidebarOpen, activeSection } = useNavigation();
  const { setSidebarOpen, setActiveSection } = useNavigationActions();

  const {
    clubId,
    loading,
    clubData,
    itemVariants,
    committee,
    events,
    subscriptions,
    pendingRegistrations,
    logout,
    isEventModalOpen,
    isCertModalOpen,
    isNotificationModalOpen,
  } = useDashboard();

  const [logoutOpen, setLogoutOpen] = useState(false);

  // Declared above the early returns below, like every other hook here.
  const ready = !loading && !!clubData;
  useEffect(() => {
    if (!ready) return;
    return preloadAfterPaint([
      () => import('./EventModal'),
      () => import('./CertificateModal'),
      () => import('./NotificationModal'),
    ]);
  }, [ready]);

  const sidebarItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Home, color: 'from-emerald-500 to-sky-500' },
    { id: 'committee', label: 'Committee', icon: Users, color: 'from-purple-500 to-pink-500' },
    { id: 'events', label: 'Events', icon: Calendar, color: 'from-orange-500 to-red-500' },
    { id: 'rsvps', label: 'RSVPs', icon: Bookmark, color: 'from-blue-500 to-indigo-500' },
    { id: 'registrations', label: 'Registrations', icon: ClipboardCheck, color: 'from-amber-500 to-orange-500' },
    {
      id: 'certificates',
      label: 'Certificates',
      icon: Award,
      color: 'from-green-500 to-emerald-500',
    },
    {
      id: 'feedback',
      label: 'Feedback',
      icon: MessageSquare,
      color: 'from-yellow-500 to-orange-500',
    },
    { id: 'subscriptions', label: 'Subscriptions', icon: Bell, color: 'from-teal-500 to-cyan-500' },
    { id: 'analytics', label: 'Analytics', icon: BarChart3, color: 'from-rose-500 to-pink-500' },
    { id: 'activity', label: 'Activity', icon: History, color: 'from-slate-500 to-gray-600' },
    { id: 'settings', label: 'Settings', icon: Settings, color: 'from-violet-500 to-purple-500' },
  ];
  if (!clubId) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Club ID is missing</h2>
          <p className="text-gray-600">
            This URL does not include a club identifier. Please check the link.
          </p>
        </div>
      </div>
    );
  }
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }
  if (!clubData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Club Not Found</h2>
          <p className="text-gray-600">
            The club you&apos;re looking for doesn&apos;t exist or you don&apos;t have access to it.
          </p>
        </div>
      </div>
    );
  }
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
              <img
                src={clubData.logo_url || '/placeholder.svg'}
                alt={clubData.name}
                className="w-12 h-12 rounded-xl object-cover shadow-lg"
              />
              <div>
                <h1 className="text-xl font-bold text-gray-800">{clubData.name}</h1>
                <p className="text-sm text-gray-600">Club Dashboard</p>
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
                {item.id === 'committee' && committee.length > 0 && (
                  <span className="bg-blue-100 text-blue-700 text-xs rounded-full px-2 py-1 ml-auto">
                    {committee.length}
                  </span>
                )}
                {item.id === 'registrations' && pendingRegistrations > 0 && (
                  <span className="bg-amber-100 text-amber-800 text-xs rounded-full px-2 py-1 ml-auto" title="Payments waiting for you to verify">
                    {pendingRegistrations}
                  </span>
                )}
                {item.id === 'events' && events.length > 0 && (
                  <span className="bg-orange-100 text-orange-700 text-xs rounded-full px-2 py-1 ml-auto">
                    {events.length}
                  </span>
                )}
                {item.id === 'subscriptions' &&
                  subscriptions.filter((s) => s.status === 'active').length > 0 && (
                    <span className="bg-teal-100 text-teal-700 text-xs rounded-full px-2 py-1 ml-auto">
                      {subscriptions.filter((s) => s.status === 'active').length}
                    </span>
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
                <h2 className="text-xl font-bold text-gray-800 capitalize">{activeSection}</h2>
                <p className="text-sm text-gray-600">
                  {activeSection === 'dashboard' && `Manage ${clubData.name}`}
                  {activeSection === 'committee' && 'Manage committee members'}
                  {activeSection === 'events' && 'Create and manage events'}
                  {activeSection === 'rsvps' && 'View event registrations'}
                  {activeSection === 'certificates' && 'Generate and manage certificates'}
                  {activeSection === 'feedback' && 'Monitor event feedback'}
                  {activeSection === 'subscriptions' && 'Manage club subscribers'}
                  {activeSection === 'analytics' && 'View club performance'}
                  {activeSection === 'settings' && 'Configure club settings'}
                  {activeSection === 'activity' && 'Everything changed from this club account'}
                  {activeSection === 'registrations' && 'Form answers and payments to verify'}
                </p>
              </div>
            </div>

            <div className="relative">
              <motion.div
                className="flex items-center space-x-2 cursor-pointer"
                whileHover={{ scale: 1.05 }}
                onClick={() => setLogoutOpen(!logoutOpen)}
              >
                <img
                  src={clubData.logo_url || '/placeholder.svg'}
                  alt={clubData.name}
                  className="w-10 h-10 rounded-full object-cover border-2 border-gray-200"
                />
                <div className="hidden md:block">
                  <p className="text-sm font-semibold text-gray-800">{clubData.name}</p>
                  <p className="text-xs text-gray-600">Club Admin</p>
                </div>
              </motion.div>

              {logoutOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-50"
                >
                  <div className="py-2">
                    <motion.button
                      onClick={logout}
                      className="w-full px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-red-500 to-red-600 rounded-lg shadow-md hover:shadow-lg transition-all duration-300"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      Logout
                    </motion.button>
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        </motion.header>

        {/* Page Content */}
        <main className="p-6">
          <SetupBanner club={clubData} />
          <DashboardTabs activeSection={activeSection} />
        </main>
      </div>

      {/* Floating Notifications */}
      <FloatingNotifications />

      {/* Toast Notifications */}
      <ToastNotifications />

      {/* Event Modal */}
      <DeferredPanel active={isEventModalOpen}>
        <EventModal />
      </DeferredPanel>

      {/* Certificate Modal */}
      <DeferredPanel active={isCertModalOpen}>
        <CertificateModal />
      </DeferredPanel>

      {/* Notification Modal */}
      <DeferredPanel active={isNotificationModalOpen}>
        <NotificationModal />
      </DeferredPanel>

      {/* Mobile Sidebar Overlay */}
      <SidebarOverlay />
    </div>
  );
}
