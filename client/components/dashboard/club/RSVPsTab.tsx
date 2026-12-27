'use client';
import { useTabActive } from '../shared/RetainedTabs';

import { DataTable } from '../shared/DataTable';
import { FormField } from '../shared/FormField';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Download } from 'lucide-react';
import { apiFetch, API_BASE } from '../../../lib/api/http';
import { useDashboard } from './context';

export default function RSVPsTab() {
  const {
    rsvps,
    events,
    containerVariants,
    handleExportRSVPs,
    itemVariants,
    formatDate,
    clubId,
    clubData,
    showSuccessToast,
    showErrorToast,
  } = useDashboard();
  const [filter, setFilter] = useState<'all' | 'past' | 'upcoming' | 'cancelled'>('all');

  const [eventFilter, setEventFilter] = useState('');

  const [sortBy, setSortBy] = useState<'date' | 'name' | 'event'>('date');

  const handleDownloadRSVPbyEvent = async (eventId: string) => {
    try {
      const res = await apiFetch(
        `${API_BASE}/api/clubs/${clubId}/rsvps/download?eventId=${eventId}`,
        {
          method: 'GET',
        },
      );

      if (!res.ok) {
        throw new Error('Failed to download RSVP data');
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${clubData?.name}-event-${eventId}-rsvps.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();

      showSuccessToast('RSVP data downloaded successfully');
    } catch (error) {
      console.error('Error downloading RSVP data:', error);
      showErrorToast('Failed to download RSVP data');
    }
  };

  const renderRSVPs = () => {
    // Filter RSVPs based on selected filters
    const filteredRSVPs = rsvps
      .filter((rsvp) => {
        const event = events.find((e) => e.id === rsvp.event_id);
        if (!event) return false;

        // Apply status filter
        if (filter === 'past' && new Date(event.event_date) >= new Date()) return false;
        if (filter === 'upcoming' && new Date(event.event_date) < new Date()) return false;
        if (filter === 'cancelled' && rsvp.status !== 'cancelled') return false;

        // Apply event name filter
        if (eventFilter && !event.title.toLowerCase().includes(eventFilter.toLowerCase())) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        const eventA = events.find((e) => e.id === a.event_id);
        const eventB = events.find((e) => e.id === b.event_id);

        // Apply sorting
        switch (sortBy) {
          case 'date':
            return new Date(a.rsvp_time).getTime() - new Date(b.rsvp_time).getTime();
          case 'name':
            return (a.user_name || '').localeCompare(b.user_name || '');
          case 'event':
            return (eventA?.title || '').localeCompare(eventB?.title || '');
          default:
            return 0;
        }
      });

    // Get unique event names for filter dropdown
    const eventNames = [...new Set(events.map((event) => event.title))];

    return (
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-6"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <h2 className="text-2xl font-bold text-gray-800">RSVP Management</h2>
          <div className="flex flex-col md:flex-row gap-4">
            <motion.button
              onClick={() => handleExportRSVPs()}
              className="px-6 py-3 bg-gradient-to-r from-blue-500 to-indigo-500 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Download className="w-5 h-5 mr-2 inline" />
              Export All RSVPs
            </motion.button>
          </div>
        </div>

        {/* Filter Controls */}
        <motion.div
          variants={itemVariants}
          className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FormField
              label={<>Time Filter</>}
              labelProps={{ className: 'block text-sm font-medium text-gray-700 mb-2' }}
            >
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value as any)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All RSVPs</option>
                <option value="upcoming">Upcoming Events</option>
                <option value="past">Past Events</option>
                <option value="cancelled">Cancelled RSVPs</option>
              </select>
            </FormField>

            <FormField
              label={<>Event Filter</>}
              labelProps={{ className: 'block text-sm font-medium text-gray-700 mb-2' }}
            >
              <select
                value={eventFilter}
                onChange={(e) => setEventFilter(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">All Events</option>
                {eventNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              label={<>Sort By</>}
              labelProps={{ className: 'block text-sm font-medium text-gray-700 mb-2' }}
            >
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="date">RSVP Date</option>
                <option value="name">Attendee Name</option>
                <option value="event">Event Name</option>
              </select>
            </FormField>
          </div>
        </motion.div>

        {/* RSVPs Table */}
        <motion.div
          variants={itemVariants}
          className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden"
        >
          <div className="overflow-x-auto">
            <DataTable className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">
                    Attendee
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Event</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">
                    Event Date
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">
                    RSVP Date
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">
                    Status
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredRSVPs.length > 0 ? (
                  filteredRSVPs
                    .filter((rsvp) => rsvp.user_email && rsvp.user_id && rsvp.user_name)
                    .map((rsvp, index) => {
                      const event = events.find((e) => e.id === rsvp.event_id);
                      return (
                        <tr key={index} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4">
                            <div>
                              <p className="font-semibold text-gray-800">
                                {rsvp.user_name || 'Unknown User'}
                              </p>
                              <p className="text-sm text-gray-600">{rsvp.user_email}</p>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <p className="text-gray-800">{event?.title || 'Event not found'}</p>
                            <p className="text-xs text-gray-500">{event?.location}</p>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-600">
                            {event ? formatDate(event.event_date) : 'N/A'}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-600">
                            {formatDate(rsvp.rsvp_time)}
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={`px-3 py-1 rounded-lg text-sm font-medium ${
                                rsvp.status === 'confirmed'
                                  ? 'bg-green-100 text-green-700'
                                  : 'bg-red-100 text-red-700'
                              }`}
                            >
                              {rsvp.status}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <motion.button
                              onClick={() => handleDownloadRSVPbyEvent(rsvp.event_id)}
                              className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                              whileHover={{ scale: 1.1 }}
                            >
                              <Download className="w-4 h-4" />
                            </motion.button>
                          </td>
                        </tr>
                      );
                    })
                ) : (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                      No RSVPs found matching your filters
                    </td>
                  </tr>
                )}
              </tbody>
            </DataTable>
          </div>
        </motion.div>

        {/* RSVP Stats */}
        <motion.div
          variants={itemVariants}
          className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100"
        >
          <h3 className="text-xl font-bold text-gray-800 mb-6">RSVP Statistics</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-xl font-bold text-white">{rsvps.length}</span>
              </div>
              <h4 className="font-semibold text-gray-800">Total RSVPs</h4>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-xl font-bold text-white">
                  {rsvps.filter((r) => r.status === 'confirmed').length}
                </span>
              </div>
              <h4 className="font-semibold text-gray-800">Confirmed</h4>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-r from-red-500 to-pink-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-xl font-bold text-white">
                  {rsvps.filter((r) => r.status === 'cancelled').length}
                </span>
              </div>
              <h4 className="font-semibold text-gray-800">Cancelled</h4>
            </div>
          </div>
        </motion.div>
      </motion.div>
    );
  };
  const active = useTabActive();
  if (!active) return null;
  return renderRSVPs();
}
