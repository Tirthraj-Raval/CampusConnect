'use client';
import { useTabActive } from '../shared/RetainedTabs';

import { motion } from 'framer-motion';
import { Bell, Calendar, Award, Users, Star, TrendingUp, Target } from 'lucide-react';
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
  LineChart,
  Line,
  AreaChart,
  Area,
} from 'recharts';
import { useDashboard } from './context';

export default function AnalyticsTab() {
  const {
    containerVariants,
    analytics,
    itemVariants,
    cardVariants,
    events,
    feedback,
    certificates,
    COLORS,
    getStats,
  } = useDashboard();
  const renderAnalytics = () => (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-8"
    >
      <h2 className="text-2xl font-bold text-gray-800">Analytics Dashboard</h2>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          {
            label: 'Total Events',
            value: analytics?.total_events || 0,
            icon: Calendar,
            color: 'from-blue-500 to-indigo-500',
            change: '+12%',
          },
          {
            label: 'Total RSVPs',
            value: analytics?.total_rsvps || 0,
            icon: Users,
            color: 'from-green-500 to-emerald-500',
            change: '+8%',
          },
          {
            label: 'Certificates',
            value: analytics?.total_certificates || 0,
            icon: Award,
            color: 'from-yellow-500 to-orange-500',
            change: '+15%',
          },
          {
            label: 'Subscribers',
            value: analytics?.total_subscribers || 0,
            icon: Bell,
            color: 'from-purple-500 to-pink-500',
            change: '+22%',
          },
        ].map((metric, index) => (
          <motion.div
            key={metric.label}
            variants={itemVariants}
            whileHover={cardVariants.hover}
            className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100"
          >
            <div className="flex items-center justify-between mb-4">
              <motion.div
                className={`w-12 h-12 bg-gradient-to-r ${metric.color} rounded-xl flex items-center justify-center shadow-lg`}
                whileHover={{ rotate: [0, -10, 10, 0] }}
                transition={{ duration: 0.5 }}
              >
                <metric.icon className="w-6 h-6 text-white" />
              </motion.div>
              <span className="text-green-500 text-sm font-semibold">{metric.change}</span>
            </div>
            <h3 className="text-sm font-medium text-gray-600 mb-1">{metric.label}</h3>
            <p className="text-3xl font-bold text-gray-900">{metric.value}</p>
          </motion.div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Event Engagement Comparison Chart */}
        <motion.div
          variants={itemVariants}
          className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100"
        >
          <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center">
            <BarChart className="w-6 h-6 mr-2 text-indigo-500" />
            Event Engagement Comparison
          </h3>
          <ResponsiveContainer width="100%" height={350}>
            <BarChart
              data={events
                .map((event) => ({
                  name:
                    event.title.length > 12 ? `${event.title.substring(0, 12)}...` : event.title,
                  feedbackCount: feedback.filter((f) => f.event_id === event.id).length,
                  avgRating:
                    feedback
                      .filter((f) => f.event_id === event.id)
                      .reduce((acc, curr) => acc + curr.rating, 0) /
                    (feedback.filter((f) => f.event_id === event.id).length || 1),
                  certificates: certificates.filter((c) => c.event_id === event.id).length,
                }))
                .sort((a, b) => b.feedbackCount - a.feedbackCount)
                .slice(0, 8)}
              margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis
                dataKey="name"
                angle={-45}
                textAnchor="end"
                height={70}
                tick={{ fontSize: 12 }}
                stroke="#6b7280"
              />
              <YAxis yAxisId="left" orientation="left" stroke="#4F46E5" />
              <YAxis yAxisId="right" orientation="right" stroke="#10B981" domain={[0, 5]} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '12px',
                  boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                }}
                formatter={(value, name) => {
                  if (name === 'Avg Rating' && typeof value === 'number')
                    return [value.toFixed(1), name];
                  return [value, name];
                }}
              />
              <Legend />
              <Bar
                yAxisId="left"
                dataKey="feedbackCount"
                name="Feedback Received"
                fill="#4F46E5"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                yAxisId="left"
                dataKey="certificates"
                name="Certificates Issued"
                fill="#6366F1"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                yAxisId="right"
                dataKey="avgRating"
                name="Avg Rating"
                fill="#10B981"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
          <p className="text-sm text-gray-500 mt-2">
            Compares engagement metrics across events - feedback volume, certificates issued, and
            average ratings
          </p>
        </motion.div>

        {/* RSVP Trends Chart */}
        <motion.div
          variants={itemVariants}
          className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100"
        >
          <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center">
            <TrendingUp className="w-6 h-6 mr-2 text-green-500" />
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
                stroke="#10B981"
                fill="#10B981"
                fillOpacity={0.2}
                strokeWidth={3}
              />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Feedback Distribution */}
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
                label={({ rating, percent }) => `${rating}★ ${((percent ?? 0) * 100).toFixed(0)}%`}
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

        {/* Subscriber Growth */}
        <motion.div
          variants={itemVariants}
          className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100"
        >
          <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center">
            <Users className="w-6 h-6 mr-2 text-purple-500" />
            Subscriber Growth
          </h3>
          <ResponsiveContainer width="100%" height={300}>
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
                stroke="#8B5CF6"
                strokeWidth={3}
                dot={{ fill: '#8B5CF6', strokeWidth: 2, r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* Performance Summary */}
      <motion.div
        variants={itemVariants}
        className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100"
      >
        <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center">
          <Target className="w-6 h-6 mr-2 text-green-500" />
          Performance Summary
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="w-20 h-20 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl font-bold text-white">{getStats().completedEvents}</span>
            </div>
            <h4 className="font-semibold text-gray-800">Completed Events</h4>
            <p className="text-sm text-gray-600">Successfully organized</p>
          </div>
          <div className="text-center">
            <div className="w-20 h-20 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl font-bold text-white">{getStats().avgRating}</span>
            </div>
            <h4 className="font-semibold text-gray-800">Average Rating</h4>
            <p className="text-sm text-gray-600">Event satisfaction</p>
          </div>
          <div className="text-center">
            <div className="w-20 h-20 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl font-bold text-white">{getStats().upcomingEvents}</span>
            </div>
            <h4 className="font-semibold text-gray-800">Upcoming Events</h4>
            <p className="text-sm text-gray-600">Scheduled ahead</p>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
  const active = useTabActive();
  if (!active) return null;
  return renderAnalytics();
}
