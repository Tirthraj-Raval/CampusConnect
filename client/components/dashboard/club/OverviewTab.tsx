'use client';
import { useTabActive } from '../shared/RetainedTabs';

import { StatCard } from '../shared/StatCard';

import { motion } from 'framer-motion';
import {
  Bell,
  Calendar,
  Award,
  Users,
  Star,
  MessageSquare,
  TrendingUp,
  MapPin,
  Plus,
  Edit,
} from 'lucide-react';
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts';
import { useDashboard } from './context';

export default function OverviewTab() {
  const {
    getStats,
    containerVariants,
    itemVariants,
    cardVariants,
    analytics,
    COLORS,
    setSelectedEvent,
    setIsEventModalOpen,
    events,
    formatDate,
    feedback,
    getTimeSince,
    subscriptions,
  } = useDashboard();
  const renderDashboard = () => {
    const stats = getStats();

    return (
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-8"
      >
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              label: 'Total Events',
              value: stats.totalEvents,
              icon: Calendar,
              color: 'from-blue-500 to-indigo-500',
            },
            {
              label: 'Total RSVPs',
              value: stats.totalRSVPs,
              icon: Users,
              color: 'from-green-500 to-emerald-500',
            },
            {
              label: 'Certificates Issued',
              value: stats.totalCertificates,
              icon: Award,
              color: 'from-yellow-500 to-orange-500',
            },
            {
              label: 'Active Subscribers',
              value: stats.totalSubscribers,
              icon: Bell,
              color: 'from-purple-500 to-pink-500',
            },
          ].map((stat, index) => (
            <StatCard
              key={stat.label}
              variants={itemVariants}
              whileHover={cardVariants.hover}
              className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 mb-1">{stat.label}</p>
                  <p className="text-3xl font-bold text-gray-900">{stat.value}</p>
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
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* RSVP Trends Chart */}
          <motion.div
            variants={itemVariants}
            className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100"
          >
            <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center">
              <TrendingUp className="w-6 h-6 mr-2 text-blue-500" />
              RSVP Trends
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={analytics?.rsvp_trends || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" stroke="#6b7280" />
                <YAxis stroke="#6b7280" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '12px',
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="count"
                  stroke="#3B82F6"
                  fill="#3B82F6"
                  fillOpacity={0.2}
                  strokeWidth={3}
                />
              </AreaChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Feedback Distribution Chart */}
          <motion.div
            variants={itemVariants}
            className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100"
          >
            <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center">
              <Star className="w-6 h-6 mr-2 text-yellow-500" />
              Feedback Distribution
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={analytics?.feedback_pie || []}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ rating, percent = 0 }) => `${rating}★ ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="count"
                >
                  {(analytics?.feedback_pie || []).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </motion.div>
        </div>

        {/* Upcoming Events */}
        <motion.div
          variants={itemVariants}
          className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100"
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-gray-800 flex items-center">
              <Calendar className="w-6 h-6 mr-2 text-green-500" />
              Upcoming Events
            </h3>
            <motion.button
              onClick={() => {
                setSelectedEvent(null);
                setIsEventModalOpen(true);
              }}
              className="px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Plus className="w-4 h-4 mr-2 inline" />
              New Event
            </motion.button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {events
              .filter((e) => new Date(e.event_date) >= new Date())
              .sort((a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime())
              .slice(0, 6)
              .map((event) => (
                <motion.div
                  key={event.id}
                  className="bg-gray-50 rounded-xl p-4 border border-gray-100 hover:shadow-lg transition-all duration-300"
                  whileHover={{ y: -4 }}
                >
                  <h4 className="font-semibold text-gray-800 mb-2">{event.title}</h4>
                  <div className="space-y-2 text-sm text-gray-600">
                    <div className="flex items-center">
                      <Calendar className="w-4 h-4 mr-2" />
                      {formatDate(event.event_date)}
                    </div>
                    <div className="flex items-center">
                      <MapPin className="w-4 h-4 mr-2" />
                      {event.location}
                    </div>
                    <div className="flex items-center">
                      <Users className="w-4 h-4 mr-2" />
                      {event.rsvps}/{event.max_capacity} RSVPs
                    </div>
                  </div>
                  <div className="mt-4 flex justify-between items-center">
                    <span
                      className={`px-2 py-1 rounded-lg text-xs font-medium ${
                        event.status === 'Published'
                          ? 'bg-green-100 text-green-700'
                          : event.status === 'Draft'
                            ? 'bg-yellow-100 text-yellow-700'
                            : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {event.status}
                    </span>
                    <motion.button
                      onClick={() => {
                        setSelectedEvent(event);
                        setIsEventModalOpen(true);
                      }}
                      className="text-blue-500 hover:text-blue-700 transition-colors"
                      whileHover={{ scale: 1.1 }}
                    >
                      <Edit className="w-4 h-4" />
                    </motion.button>
                  </div>
                </motion.div>
              ))}
          </div>
        </motion.div>

        {/* Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Recent Feedback */}
          <motion.div
            variants={itemVariants}
            className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100"
          >
            <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center">
              <MessageSquare className="w-6 h-6 mr-2 text-purple-500" />
              Recent Feedback
            </h3>
            <div className="space-y-4">
              {feedback.slice(0, 5).map((item) => (
                <div key={item.id} className="border-l-4 border-purple-500 pl-4 py-2">
                  <div className="flex items-center space-x-2 mb-1">
                    <div className="flex text-yellow-400">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`w-4 h-4 ${i < item.rating ? 'fill-current' : ''}`}
                        />
                      ))}
                    </div>
                    <span className="text-sm text-gray-600">{item.event_title}</span>
                  </div>
                  <p className="text-sm text-gray-700">{item.comment || 'No comment'}</p>
                  <p className="text-xs text-gray-500 mt-1">{getTimeSince(item.submitted_at)}</p>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Recent Subscribers */}
          <motion.div
            variants={itemVariants}
            className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100"
          >
            <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center">
              <Users className="w-6 h-6 mr-2 text-teal-500" />
              Recent Subscribers
            </h3>
            <div className="space-y-4">
              {subscriptions
                .sort(
                  (a, b) =>
                    new Date(b.subscribed_at).getTime() - new Date(a.subscribed_at).getTime(),
                )
                .slice(0, 5)
                .map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0"
                  >
                    <div>
                      <p className="text-sm font-medium text-gray-800">
                        {sub.user_name || 'Unknown User'}
                      </p>
                      <p className="text-xs text-gray-600">{sub.user_email}</p>
                    </div>
                    <span className="text-xs text-gray-500">{getTimeSince(sub.subscribed_at)}</span>
                  </div>
                ))}
            </div>
          </motion.div>
        </div>
      </motion.div>
    );
  };
  const active = useTabActive();
  if (!active) return null;
  return renderDashboard();
}
