'use client';
import { useTabActive } from '../shared/RetainedTabs';
import { useNavigationActions } from '../shared/Navigation';

import { EmptyState } from '../shared/EmptyState';
import { StatCard } from '../shared/StatCard';

import { motion } from 'framer-motion';
import {
  Bell,
  Calendar,
  Award,
  Activity,
  Users,
  Star,
  MapPin,
  Bookmark,
  BarChart3,
  PieChart as PieChartIcon,
} from 'lucide-react';
import {
  BarChart,
  Legend,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useDashboard } from './context';

export default function OverviewTab() {
  const { setActiveSection } = useNavigationActions();

  const {
    containerVariants,
    itemVariants,
    student,
    activityStatus,
    getStats,
    cardVariants,
    events,
    fetchEventDetails,
    subscribedEvents,
    rsvps,
    subscriptions,
    certificates,
  } = useDashboard();
  const renderDashboard = () => (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-8"
    >
      {/* Welcome Header */}
      <motion.div variants={itemVariants} className="relative overflow-hidden">
        <div className="bg-gradient-to-br from-emerald-500 via-sky-500 to-purple-600 rounded-3xl p-8 text-white shadow-2xl">
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-6">
                <motion.div
                  className="w-20 h-20 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center border border-white/30"
                  animate={{ rotate: [0, 360] }}
                  transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
                >
                  <span className="text-3xl font-bold">CC</span>
                </motion.div>
                <div>
                  <h1 className="text-4xl font-bold mb-2">
                    Welcome back, {student?.name || 'Student'}!
                  </h1>
                  <p className="text-xl text-white/80 font-medium">
                    Ready to explore what's happening today?
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-4">
                <div
                  className={`flex items-center space-x-2 px-4 py-2 rounded-full ${
                    activityStatus === 'Active'
                      ? 'bg-green-500/20 border border-green-300/30'
                      : 'bg-gray-500/20 border border-gray-300/30'
                  }`}
                >
                  <motion.div
                    className={`w-3 h-3 rounded-full ${
                      activityStatus === 'Active' ? 'bg-green-400' : 'bg-gray-400'
                    }`}
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  />
                  <span className="text-sm font-medium">{activityStatus}</span>
                </div>
              </div>
            </div>
          </div>
          <div className="absolute inset-0 opacity-30">
            <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-white/20 to-transparent rounded-full -translate-y-48 translate-x-48"></div>
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-gradient-to-tr from-white/20 to-transparent rounded-full translate-y-32 -translate-x-32"></div>
          </div>
        </div>
      </motion.div>

      {/* Quick Stats */}
      <motion.div
        variants={itemVariants}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6"
      >
        {[
          {
            label: 'Total Events',
            value: getStats().totalEvents,
            icon: Calendar,
            color: 'from-emerald-500 to-emerald-600',
            bgColor: 'bg-emerald-50',
            textColor: 'text-emerald-700',
          },
          {
            label: 'My RSVPs',
            value: getStats().myRsvps,
            icon: Bookmark,
            color: 'from-sky-500 to-sky-600',
            bgColor: 'bg-sky-50',
            textColor: 'text-sky-700',
          },
          {
            label: 'Subscriptions',
            value: getStats().mySubscriptions,
            icon: Users,
            color: 'from-purple-500 to-purple-600',
            bgColor: 'bg-purple-50',
            textColor: 'text-purple-700',
          },
          {
            label: 'Certificates',
            value: getStats().myCertificates,
            icon: Award,
            color: 'from-orange-500 to-orange-600',
            bgColor: 'bg-orange-50',
            textColor: 'text-orange-700',
          },
          {
            label: 'Notifications',
            value: getStats().unreadNotifications,
            icon: Bell,
            color: 'from-rose-500 to-rose-600',
            bgColor: 'bg-rose-50',
            textColor: 'text-rose-700',
          },
        ].map((stat, index) => (
          <StatCard
            key={stat.label}
            variants={cardVariants}
            whileHover="hover"
            className={`${stat.bgColor} rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-100`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm font-semibold ${stat.textColor} mb-1`}>{stat.label}</p>
                <p className={`text-3xl font-bold ${stat.textColor}`}>{stat.value}</p>
              </div>
              <motion.div
                className={`w-14 h-14 bg-gradient-to-r ${stat.color} rounded-xl flex items-center justify-center shadow-lg`}
                whileHover={{ rotate: [0, -10, 10, 0] }}
                transition={{ duration: 0.5 }}
              >
                <stat.icon className="w-7 h-7 text-white" />
              </motion.div>
            </div>
          </StatCard>
        ))}
      </motion.div>

      {/* Event Capacity Monitoring */}
      <motion.div
        variants={itemVariants}
        className="bg-white rounded-3xl p-8 shadow-2xl border border-gray-100"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-800 flex items-center">
            <Activity className="w-8 h-8 text-emerald-500 mr-3" />
            Live Event Capacity
          </h2>
          <motion.div
            className="px-4 py-2 bg-emerald-100 text-emerald-700 rounded-full text-sm font-semibold"
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            Real-time Updates
          </motion.div>
        </div>
        {events.length === 0 ? (
          <EmptyState className="text-center py-12">
            <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">No events with capacity tracking available</p>
          </EmptyState>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {events
              .filter((event) => {
                const eventDate = new Date(event.event_date);
                return eventDate > new Date(); // Only upcoming events
              })
              .map((event) => {
                const availableSeats = event.maxCapacity - event.currentCount;
                const occupancyPercentage = (event.currentCount / event.maxCapacity) * 100;

                return (
                  <motion.div
                    key={event.eventId}
                    variants={cardVariants}
                    whileHover="hover"
                    className="bg-gradient-to-br from-white to-gray-50 rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-100 cursor-pointer"
                    onClick={() => fetchEventDetails(event.eventId.toString())}
                  >
                    <h3 className="font-bold text-gray-800 mb-4 text-lg">{event.title}</h3>

                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Available Seats</span>
                        <span
                          className={`font-bold text-lg ${
                            availableSeats > 10
                              ? 'text-green-600'
                              : availableSeats > 5
                                ? 'text-yellow-600'
                                : 'text-red-600'
                          }`}
                        >
                          {availableSeats}
                        </span>
                      </div>

                      <div className="space-y-2">
                        <div className="flex justify-between text-sm text-gray-600">
                          <span>Occupancy</span>
                          <span>
                            {event.currentCount}/{event.maxCapacity}
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-3">
                          <motion.div
                            className={`h-3 rounded-full ${
                              occupancyPercentage >= 90
                                ? 'bg-gradient-to-r from-red-500 to-red-600'
                                : occupancyPercentage >= 70
                                  ? 'bg-gradient-to-r from-yellow-500 to-yellow-600'
                                  : 'bg-gradient-to-r from-green-500 to-green-600'
                            }`}
                            initial={{ width: 0 }}
                            animate={{ width: `${occupancyPercentage}%` }}
                            transition={{ duration: 1, ease: 'easeOut' }}
                          />
                        </div>
                        <p className="text-xs text-gray-500 text-center">
                          {occupancyPercentage.toFixed(1)}% full
                        </p>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
          </div>
        )}
      </motion.div>

      {/* Recent Events */}
      <motion.div
        variants={itemVariants}
        className="bg-white rounded-3xl p-8 shadow-2xl border border-gray-100"
      >
        <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center">
          <Star className="w-8 h-8 text-yellow-500 mr-3" />
          Upcoming Events
        </h2>
        {subscribedEvents.length === 0 ? (
          <EmptyState className="text-center py-12">
            <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">No upcoming events from your subscribed clubs</p>
            <button
              onClick={() => setActiveSection('clubs')}
              className="mt-4 px-6 py-3 bg-gradient-to-r from-emerald-500 to-sky-500 text-white rounded-full font-semibold hover:shadow-lg transition-all duration-300"
            >
              Explore Clubs
            </button>
          </EmptyState>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {subscribedEvents
              .filter((event) => {
                const eventDate = new Date(event.event_date);
                return eventDate > new Date();
              })
              .slice(0, 6)
              .map((event, index) => (
                <motion.div
                  key={event.id}
                  variants={cardVariants}
                  whileHover="hover"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: index * 0.1 }}
                  className="bg-gradient-to-br from-white to-gray-50 rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-100 cursor-pointer"
                  onClick={() => fetchEventDetails(event.id)}
                >
                  <div className="flex items-start justify-between mb-4">
                    <motion.div
                      className="w-14 h-14 bg-gradient-to-r from-emerald-500 to-sky-500 rounded-xl flex items-center justify-center text-white text-2xl shadow-lg"
                      whileHover={{ rotate: [0, -10, 10, 0] }}
                      transition={{ duration: 0.5 }}
                    >
                      🎯
                    </motion.div>
                    <span className="text-xs text-emerald-600 font-bold bg-emerald-50 px-3 py-1 rounded-full">
                      {new Date(event.event_date).toLocaleDateString()}
                    </span>
                  </div>

                  <h3 className="font-bold text-gray-800 mb-2 text-lg">{event.title}</h3>
                  <p className="text-sm text-gray-600 mb-4 line-clamp-2">{event.club_name}</p>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center text-sm text-gray-500">
                      <MapPin className="w-4 h-4 mr-1" />
                      <span className="truncate">{event.location}</span>
                    </div>
                    <motion.button
                      className="text-sm bg-gradient-to-r cursor-pointer from-emerald-500 to-sky-500 text-white px-4 py-2 rounded-full font-bold shadow-md hover:shadow-lg transition-all duration-300"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      View
                    </motion.button>
                  </div>
                </motion.div>
              ))}
          </div>
        )}
      </motion.div>
      {/* Engagement Analytics Section */}
      <motion.div
        variants={itemVariants}
        className="bg-white rounded-3xl p-8 shadow-2xl border border-gray-100"
      >
        <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center">
          <Activity className="w-8 h-8 text-indigo-500 mr-3" />
          Your Engagement Analytics
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Comparison Bar Chart */}
          <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl p-6 border border-indigo-200">
            <h3 className="text-lg font-semibold text-indigo-700 mb-4 flex items-center">
              <BarChart3 className="w-5 h-5 mr-2" />
              Your Engagement Across Categories
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={[
                    { name: 'RSVPs', value: rsvps.length, fill: '#6366f1' },
                    { name: 'Subscriptions', value: subscriptions.length, fill: '#8b5cf6' },
                    { name: 'Certificates', value: certificates.length, fill: '#a855f7' },
                  ]}
                  margin={{ top: 20, right: 20, left: 0, bottom: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#c7d2fe" />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: '#4f46e5' }}
                    axisLine={{ stroke: '#a5b4fc' }}
                  />
                  <YAxis tick={{ fill: '#4f46e5' }} axisLine={{ stroke: '#a5b4fc' }} />
                  <Tooltip
                    contentStyle={{
                      background: 'rgba(255, 255, 255, 0.96)',
                      borderColor: '#a5b4fc',
                      borderRadius: '0.5rem',
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                    }}
                  />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]} animationDuration={1500}>
                    {[
                      { name: 'RSVPs', value: rsvps.length, fill: '#6366f1' },
                      { name: 'Subscriptions', value: subscriptions.length, fill: '#8b5cf6' },
                      { name: 'Certificates', value: certificates.length, fill: '#a855f7' },
                    ].map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-sm text-indigo-600 mt-2 text-center">
              Track your campus involvement across different activities
            </p>
          </div>

          {/* Pie Chart */}
          <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-2xl p-6 border border-emerald-200">
            <h3 className="text-lg font-semibold text-emerald-700 mb-4 flex items-center">
              <PieChartIcon className="w-5 h-5 mr-2" />
              Event Participation Status
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={[
                      {
                        name: 'Upcoming',
                        value: rsvps.filter((r) => new Date(r.event_date) > new Date()).length,
                        color: '#10b981',
                      },
                      {
                        name: 'Completed',
                        value: rsvps.filter((r) => new Date(r.event_date) <= new Date()).length,
                        color: '#3b82f6',
                      },
                    ]}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                    label={({ name, percent = 0 }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {[
                      {
                        name: 'Upcoming',
                        value: rsvps.filter((r) => new Date(r.event_date) > new Date()).length,
                        color: '#10b981',
                      },
                      {
                        name: 'Completed',
                        value: rsvps.filter((r) => new Date(r.event_date) <= new Date()).length,
                        color: '#3b82f6',
                      },
                    ].map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number, name: string) => [`${value} events`, name]}
                    contentStyle={{
                      background: 'rgba(255, 255, 255, 0.96)',
                      borderColor: '#a5b4fc',
                      borderRadius: '0.5rem',
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                    }}
                  />
                  <Legend
                    formatter={(value: string) => (
                      <span className="text-sm text-gray-700">
                        {value === 'Upcoming' ? '🔵 Upcoming' : '🟢 Completed'}
                      </span>
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <p className="text-sm text-emerald-600 mt-2 text-center">
              {rsvps.length > 0
                ? `You've completed ${rsvps.filter((r) => new Date(r.event_date) <= new Date()).length} events`
                : 'No events attended yet'}
            </p>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
  const active = useTabActive();
  if (!active) return null;
  return renderDashboard();
}
