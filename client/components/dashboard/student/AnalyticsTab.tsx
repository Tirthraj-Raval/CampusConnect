'use client';
import { useTabActive } from '../shared/RetainedTabs';

import { motion } from 'framer-motion';
import { Activity, Users, TrendingUp, Clock, BarChart3, Target, Zap, Heart } from 'lucide-react';
import {
  BarChart,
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

export default function AnalyticsTab() {
  const {
    containerVariants,
    itemVariants,
    subscriptions,
    rsvps,
    certificates,
    notifications,
    allEvents,
  } = useDashboard();
  const getEventsByMonth = () => {
    const months = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];
    const monthCounts = new Array(12).fill(0);
    allEvents.forEach((event) => {
      const month = new Date(event.event_date).getMonth();
      monthCounts[month]++;
    });
    return monthCounts.map((count, index) => ({
      month: months[index],
      events: count,
    }));
  };

  const getRSVPByStatus = () => {
    const upcoming = rsvps.filter((rsvp) => new Date(rsvp.event_date) > new Date()).length;
    const completed = rsvps.filter((rsvp) => new Date(rsvp.event_date) <= new Date()).length;

    return [
      { name: 'Upcoming', value: upcoming, color: '#10b981' },
      { name: 'Completed', value: completed, color: '#3b82f6' },
      { name: 'Available', value: Math.max(0, allEvents.length - rsvps.length), color: '#f59e0b' },
    ];
  };

  const renderAnalytics = () => (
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
          <BarChart3 className="w-8 h-8 text-teal-500 mr-3" />
          Analytics Dashboard
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Events by Month Bar Chart */}
          <div className="bg-gradient-to-br from-teal-50 to-cyan-50 rounded-2xl p-6 border border-teal-200">
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
              <BarChart3 className="w-6 h-6 text-teal-500 mr-2" />
              Events by Month
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={getEventsByMonth()}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="events" fill="#0d9488" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* RSVP Status Pie Chart */}
          <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl p-6 border border-purple-200">
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
              <PieChart className="w-6 h-6 text-purple-500 mr-2" />
              RSVP Distribution
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={getRSVPByStatus()}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                    label={({ name, value }) => `${name}: ${value}`}
                  >
                    {getRSVPByStatus().map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Additional Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
          {/* Club Subscriptions Bar Chart */}
          <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl p-6 border border-indigo-200">
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
              <Users className="w-6 h-6 text-indigo-500 mr-2" />
              Club Engagement
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={[
                    { name: 'Subscriptions', count: subscriptions.length },
                    { name: 'RSVPs', count: rsvps.length },
                    { name: 'Certificates', count: certificates.length },
                    { name: 'Notifications', count: notifications.length },
                  ]}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#6366f1" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Activity Status Pie Chart */}
          <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-2xl p-6 border border-emerald-200">
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
              <Activity className="w-6 h-6 text-emerald-500 mr-2" />
              Activity Breakdown
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={[
                      {
                        name: 'Events Attended',
                        value: rsvps.filter((r) => new Date(r.event_date) <= new Date()).length,
                        color: '#10b981',
                      },
                      {
                        name: 'Upcoming Events',
                        value: rsvps.filter((r) => new Date(r.event_date) > new Date()).length,
                        color: '#3b82f6',
                      },
                      { name: 'Club Subscriptions', value: subscriptions.length, color: '#8b5cf6' },
                      { name: 'Certificates', value: certificates.length, color: '#f59e0b' },
                    ]}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                    label={({ name, value }) => ((value ?? 0) > 0 ? `${name}: ${value ?? 0}` : '')}
                  >
                    {[
                      {
                        name: 'Events Attended',
                        value: rsvps.filter((r) => new Date(r.event_date) <= new Date()).length,
                        color: '#10b981',
                      },
                      {
                        name: 'Upcoming Events',
                        value: rsvps.filter((r) => new Date(r.event_date) > new Date()).length,
                        color: '#3b82f6',
                      },
                      { name: 'Club Subscriptions', value: subscriptions.length, color: '#8b5cf6' },
                      { name: 'Certificates', value: certificates.length, color: '#f59e0b' },
                    ].map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Analytics Summary */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mt-8">
          {[
            {
              label: 'Event Completion Rate',
              value: `${rsvps.length > 0 ? Math.round((rsvps.filter((r) => new Date(r.event_date) <= new Date()).length / rsvps.length) * 100) : 0}%`,
              icon: Target,
              color: 'from-green-500 to-emerald-500',
              bgColor: 'bg-green-50',
              textColor: 'text-green-700',
            },
            {
              label: 'Engagement Score',
              value: Math.min(
                100,
                rsvps.length * 10 + subscriptions.length * 5 + certificates.length * 20,
              ),
              icon: TrendingUp,
              color: 'from-blue-500 to-indigo-500',
              bgColor: 'bg-blue-50',
              textColor: 'text-blue-700',
            },
            {
              label: 'Active Subscriptions',
              value: subscriptions.length,
              icon: Heart,
              color: 'from-pink-500 to-rose-500',
              bgColor: 'bg-pink-50',
              textColor: 'text-pink-700',
            },
            {
              label: 'Achievement Level',
              value:
                certificates.length > 10
                  ? 'Expert'
                  : certificates.length > 5
                    ? 'Advanced'
                    : certificates.length > 0
                      ? 'Beginner'
                      : 'Starter',
              icon: Zap,
              color: 'from-purple-500 to-violet-500',
              bgColor: 'bg-purple-50',
              textColor: 'text-purple-700',
            },
          ].map((metric, index) => (
            <motion.div
              key={metric.label}
              variants={itemVariants}
              className={`${metric.bgColor} rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-100`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className={`text-sm font-semibold ${metric.textColor} mb-1`}>{metric.label}</p>
                  <p className={`text-2xl font-bold ${metric.textColor}`}>{metric.value}</p>
                </div>
                <motion.div
                  className={`w-12 h-12 bg-gradient-to-r ${metric.color} rounded-xl flex items-center justify-center shadow-lg`}
                  whileHover={{ rotate: [0, -10, 10, 0] }}
                  transition={{ duration: 0.5 }}
                >
                  <metric.icon className="w-6 h-6 text-white" />
                </motion.div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Activity Timeline */}
        <div className="mt-8 bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl p-6 border border-gray-200">
          <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
            <Clock className="w-6 h-6 text-gray-500 mr-2" />
            Recent Activity Timeline
          </h3>
          <div className="space-y-4">
            {rsvps.slice(0, 5).map((rsvp, index) => {
              const eventDate = new Date(rsvp.event_date);
              const isUpcoming = eventDate > new Date();

              return (
                <motion.div
                  key={rsvp.id}
                  variants={itemVariants}
                  className="flex items-center space-x-4 p-4 bg-white rounded-xl border border-gray-200"
                >
                  <div
                    className={`w-3 h-3 rounded-full ${isUpcoming ? 'bg-green-500' : 'bg-gray-400'}`}
                  ></div>
                  <div className="flex-1">
                    <p className="font-semibold text-gray-800">{rsvp.title}</p>
                    <p className="text-sm text-gray-500">{eventDate.toLocaleDateString()}</p>
                  </div>
                  <span
                    className={`text-xs px-2 py-1 rounded-full ${
                      isUpcoming ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    {isUpcoming ? 'Upcoming' : 'Completed'}
                  </span>
                </motion.div>
              );
            })}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
  const active = useTabActive();
  if (!active) return null;
  return renderAnalytics();
}
