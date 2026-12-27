'use client';
import { useTabActive } from '../shared/RetainedTabs';

import { EmptyState } from '../shared/EmptyState';

import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Search, Users, MapPin, Filter } from 'lucide-react';
import { apiFetch, API_BASE } from '../../../lib/api/http';
import { useDashboard } from './context';

export default function EventsTab() {
  const {
    containerVariants,
    itemVariants,
    eventSearchQuery,
    setEventSearchQuery,
    cardVariants,
    fetchEventDetails,
    rsvpEvent,
    setEventSearchResults,
    setLoading,
    isEventRSVPed,
    eventSearchResults,
    allEvents,
  } = useDashboard();
  const [currentPage, setCurrentPage] = useState(1);

  const [eventsPerPage] = useState(6);

  const [eventFilters, setEventFilters] = useState({
    upcoming: true,
    past: true,
    registered: true,
    available: true,
    attended: true,
    missed: true,
  });

  const [showFilters, setShowFilters] = useState(false);

  const fetchEventSearchResults = useCallback(
    async (query: string) => {
      if (!query.trim()) {
        setEventSearchResults([]);
        return;
      }

      setLoading(true);
      try {
        const res = await apiFetch(
          `${API_BASE}/api/club/events/search?query=${encodeURIComponent(query.trim())}`,
          {},
        );
        const data = await res.json();
        setEventSearchResults(data);
      } catch (err) {
        console.error('Event search error:', err);
        setEventSearchResults([]);
      }
      setLoading(false);
    },
    [setEventSearchResults, setLoading],
  );

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      fetchEventSearchResults(eventSearchQuery);
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [eventSearchQuery, fetchEventSearchResults]);

  const getEventStatus = (event: any) => {
    const eventDate = new Date(event.event_date || event.date);
    const now = new Date();
    const isRsvped = isEventRSVPed(event.id);

    if (eventDate > now) {
      return isRsvped ? 'registered' : 'available';
    } else {
      return isRsvped ? 'attended' : 'missed';
    }
  };

  const getCurrentPageEvents = () => {
    let eventsToShow = eventSearchQuery ? eventSearchResults : allEvents;

    // Apply filters
    eventsToShow = eventsToShow.filter((event) => {
      const status = getEventStatus(event);
      const eventDate = new Date(event.event_date || event.date);
      const isUpcoming = eventDate > new Date();

      if (isUpcoming && !eventFilters.upcoming) return false;
      if (!isUpcoming && !eventFilters.past) return false;

      if (status === 'registered' && !eventFilters.registered) return false;
      if (status === 'available' && !eventFilters.available) return false;
      if (status === 'attended' && !eventFilters.attended) return false;
      if (status === 'missed' && !eventFilters.missed) return false;

      return true;
    });

    const startIndex = (currentPage - 1) * eventsPerPage;
    const endIndex = startIndex + eventsPerPage;
    return eventsToShow.slice(startIndex, endIndex);
  };

  const getTotalPages = () => {
    const eventsToShow = eventSearchQuery ? eventSearchResults : allEvents;
    return Math.ceil(eventsToShow.length / eventsPerPage);
  };

  const renderEvents = () => (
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
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-800 flex items-center">
            <Calendar className="w-8 h-8 text-orange-500 mr-3" />
            All Events
          </h2>

          <div className="flex items-center space-x-4">
            <div className="relative">
              <motion.button
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center space-x-2 bg-gradient-to-r from-blue-500 to-indigo-500 text-white px-4 py-2 rounded-xl font-bold shadow-md hover:shadow-lg transition-all duration-300"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Filter className="w-5 h-5 text-white" />
                <span className="text-sm font-medium">Filters</span>
              </motion.button>

              {showFilters && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="absolute left-0 mt-2 w-64 bg-white rounded-lg p-4 border border-gray-300 shadow-lg z-50"
                >
                  <div className="space-y-3">
                    {[
                      { label: 'Upcoming', key: 'upcoming' },
                      { label: 'Past', key: 'past' },
                      { label: 'Registered', key: 'registered' },
                      { label: 'Available', key: 'available' },
                      { label: 'Attended', key: 'attended' },
                      { label: 'Missed', key: 'missed' },
                    ].map((filter) => (
                      <div
                        key={filter.key}
                        className="flex items-center justify-between px-3 py-2 rounded-md cursor-pointer hover:bg-gray-100 transition-all"
                        onClick={() =>
                          setEventFilters((prev) => ({
                            ...prev,
                            [filter.key as keyof typeof eventFilters]:
                              !prev[filter.key as keyof typeof eventFilters],
                          }))
                        }
                      >
                        <span className="text-sm font-medium text-gray-700">{filter.label}</span>
                        <div
                          className={`w-5 h-5 rounded-full border ${
                            eventFilters[filter.key as keyof typeof eventFilters]
                              ? 'bg-blue-500 border-blue-500'
                              : 'bg-transparent border-gray-400'
                          }`}
                        />
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </div>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                value={eventSearchQuery}
                onChange={(e) => setEventSearchQuery(e.target.value)}
                placeholder="Search events..."
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all duration-300"
              />
            </div>
          </div>
        </div>

        {getCurrentPageEvents().length === 0 ? (
          <EmptyState className="text-center py-12">
            <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">No events found</p>
          </EmptyState>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {getCurrentPageEvents().map((event, index) => {
                const status = getEventStatus(event);
                const statusConfig = {
                  registered: {
                    bg: 'bg-green-50 border-green-200',
                    text: 'text-green-700',
                    badge: 'bg-green-100 text-green-700',
                    label: 'Registered',
                  },
                  available: {
                    bg: 'bg-blue-50 border-blue-200',
                    text: 'text-blue-700',
                    badge: 'bg-blue-100 text-blue-700',
                    label: 'Available',
                  },
                  attended: {
                    bg: 'bg-emerald-50 border-emerald-200',
                    text: 'text-emerald-700',
                    badge: 'bg-emerald-100 text-emerald-700',
                    label: 'Attended',
                  },
                  missed: {
                    bg: 'bg-gray-50 border-gray-200',
                    text: 'text-gray-700',
                    badge: 'bg-gray-100 text-gray-700',
                    label: 'Missed',
                  },
                };

                const config = statusConfig[status as keyof typeof statusConfig];

                return (
                  <motion.div
                    key={event.id}
                    variants={cardVariants}
                    whileHover="hover"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: index * 0.1 }}
                    className={`${config.bg} rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 border cursor-pointer`}
                    onClick={() => fetchEventDetails(event.id)}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <motion.div
                        className="w-14 h-14 bg-gradient-to-r from-orange-500 to-red-500 rounded-xl flex items-center justify-center text-white text-2xl shadow-lg"
                        whileHover={{ rotate: [0, -10, 10, 0] }}
                        transition={{ duration: 0.5 }}
                      >
                        📅
                      </motion.div>
                      <span className={`text-xs font-bold px-3 py-1 rounded-full ${config.badge}`}>
                        {config.label}
                      </span>
                    </div>

                    <h3 className={`font-bold mb-2 text-lg ${config.text}`}>{event.title}</h3>
                    <p className="text-sm text-gray-600 mb-4 line-clamp-2">{event.description}</p>

                    <div className="space-y-2">
                      <div className="flex items-center text-sm text-gray-500">
                        <Calendar className="w-4 h-4 mr-2" />
                        <span>{new Date(event.event_date || event.date).toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center text-sm text-gray-500">
                        <MapPin className="w-4 h-4 mr-2" />
                        <span className="truncate">{event.location}</span>
                      </div>
                      <div className="flex items-center text-sm text-gray-500">
                        <Users className="w-4 h-4 mr-2" />
                        <span>{event.club_name}</span>
                      </div>
                    </div>

                    <div className="mt-4 flex justify-between items-center">
                      <motion.button
                        className="text-sm bg-gradient-to-r from-orange-500 to-red-500 text-white px-4 py-2 rounded-full font-bold shadow-md hover:shadow-lg transition-all duration-300"
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          fetchEventDetails(event.id);
                        }}
                      >
                        View Details
                      </motion.button>

                      {status === 'available' && (
                        <motion.button
                          className="text-sm bg-gradient-to-r from-green-500 to-emerald-500 text-white px-4 py-2 rounded-full font-bold shadow-md hover:shadow-lg transition-all duration-300"
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={(e) => {
                            e.stopPropagation();
                            rsvpEvent(event.id);
                          }}
                        >
                          RSVP
                        </motion.button>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Pagination */}
            {getTotalPages() > 1 && (
              <div className="flex justify-center items-center space-x-4">
                <motion.button
                  onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 bg-orange-100 text-orange-700 rounded-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                  whileHover={{ scale: currentPage === 1 ? 1 : 1.05 }}
                  whileTap={{ scale: currentPage === 1 ? 1 : 0.95 }}
                >
                  Previous
                </motion.button>

                <span className="text-gray-600 font-medium">
                  Page {currentPage} of {getTotalPages()}
                </span>

                <motion.button
                  onClick={() => setCurrentPage((prev) => Math.min(getTotalPages(), prev + 1))}
                  disabled={currentPage === getTotalPages()}
                  className="px-4 py-2 bg-orange-100 text-orange-700 rounded-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                  whileHover={{ scale: currentPage === getTotalPages() ? 1 : 1.05 }}
                  whileTap={{ scale: currentPage === getTotalPages() ? 1 : 0.95 }}
                >
                  Next
                </motion.button>
              </div>
            )}
          </>
        )}
      </motion.div>
    </motion.div>
  );
  const active = useTabActive();
  if (!active) return null;
  return renderEvents();
}
