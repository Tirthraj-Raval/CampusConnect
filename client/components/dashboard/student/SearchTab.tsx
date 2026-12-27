'use client';
import { useTabActive } from '../shared/RetainedTabs';
import { useNavigationActions } from '../shared/Navigation';

import { EmptyState } from '../shared/EmptyState';

import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { User, Calendar, Search, Users, MapPin } from 'lucide-react';
import type { ClubSearchResult, StudentSearchResult, EventSearchResult } from './types';
import { apiFetch, API_BASE } from '../../../lib/api/http';
import { useDashboard } from './context';

export default function SearchTab() {
  const { setActiveSection } = useNavigationActions();

  const {
    containerVariants,
    itemVariants,
    searchQuery,
    setSearchQuery,
    loading,
    fetchEventDetails,
    setLoading,
  } = useDashboard();
  const [searchResults, setSearchResults] = useState<{
    clubs: ClubSearchResult[];
    students: StudentSearchResult[];
    events: EventSearchResult[];
  }>({
    clubs: [],
    students: [],
    events: [],
  });

  const fetchSearchResults = useCallback(
    async (query: string) => {
      if (!query.trim()) {
        setSearchResults({ clubs: [], students: [], events: [] });
        return;
      }

      setLoading(true);
      try {
        const res = await apiFetch(
          `${API_BASE}/api/student/search?query=${encodeURIComponent(query.trim())}`,
          {},
        );
        const data = await res.json();
        setSearchResults(data);
      } catch (err) {
        console.error('Search error:', err);
        setSearchResults({ clubs: [], students: [], events: [] });
      }
      setLoading(false);
    },
    [setSearchResults, setLoading],
  );

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      fetchSearchResults(searchQuery);
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [searchQuery, fetchSearchResults]);

  const renderSearch = () => (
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
          <Search className="w-8 h-8 text-violet-500 mr-3" />
          Global Search
        </h2>

        <div className="relative mb-8">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-6 h-6" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search clubs, students, events..."
            className="w-full pl-12 pr-4 py-4 border border-gray-300 rounded-2xl focus:ring-2 focus:ring-violet-500 focus:border-violet-500 transition-all duration-300 text-lg"
          />
        </div>

        {loading && (
          <div className="text-center py-8">
            <motion.div
              className="w-8 h-8 border-4 border-violet-200 border-t-violet-500 rounded-full mx-auto"
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            />
            <p className="text-gray-500 mt-2">Searching...</p>
          </div>
        )}

        {!loading && searchQuery && (
          <div className="space-y-8">
            {/* Clubs Results */}
            {searchResults.clubs.length > 0 && (
              <div>
                <h3 className="text-xl font-bold text-blue-700 mb-4 flex items-center">
                  <Users className="w-6 h-6 mr-2" />
                  Clubs ({searchResults.clubs.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {searchResults.clubs.map((club, index) => (
                    <motion.div
                      key={club.id}
                      onClick={() => setActiveSection('clubs')}
                      variants={itemVariants}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: index * 0.1 }}
                      className="bg-blue-50 border border-blue-200 rounded-xl p-4 hover:shadow-lg transition-all duration-300"
                    >
                      <div className="flex items-start space-x-3">
                        <img
                          src={club.logo_url || '/placeholder.svg'}
                          alt={club.name}
                          className="w-12 h-12 object-contain rounded-lg"
                        />
                        <div className="flex-1">
                          <h4 className="font-bold text-blue-900">{club.name}</h4>
                          <p className="text-sm text-blue-700 line-clamp-2">{club.description}</p>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {/* Students Results */}
            {searchResults.students.length > 0 && (
              <div>
                <h3 className="text-xl font-bold text-green-700 mb-4 flex items-center">
                  <User className="w-6 h-6 mr-2" />
                  Students ({searchResults.students.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {searchResults.students.map((student, index) => (
                    <motion.div
                      key={student.id}
                      variants={itemVariants}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: index * 0.1 }}
                      className="bg-green-50 border border-green-200 rounded-xl p-4 hover:shadow-lg transition-all duration-300"
                    >
                      <h4 className="font-bold text-green-900">{student.name}</h4>
                      <p className="text-sm text-green-700">{student.email}</p>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {/* Events Results */}
            {searchResults.events.length > 0 && (
              <div>
                <h3 className="text-xl font-bold text-purple-700 mb-4 flex items-center">
                  <Calendar className="w-6 h-6 mr-2" />
                  Events ({searchResults.events.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {searchResults.events.map((event, index) => (
                    <motion.div
                      key={event.id}
                      variants={itemVariants}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: index * 0.1 }}
                      className="bg-purple-50 border border-purple-200 rounded-xl p-4 hover:shadow-lg transition-all duration-300 cursor-pointer"
                      onClick={() => fetchEventDetails(event.id)}
                    >
                      <h4 className="font-bold text-purple-900">{event.title}</h4>
                      <p className="text-sm text-purple-700 line-clamp-2 mb-2">
                        {event.description}
                      </p>
                      <div className="space-y-1 text-xs text-purple-600">
                        <div className="flex items-center">
                          <Calendar className="w-3 h-3 mr-1" />
                          <span>{new Date(event.event_date).toLocaleDateString()}</span>
                        </div>
                        <div className="flex items-center">
                          <MapPin className="w-3 h-3 mr-1" />
                          <span>{event.location}</span>
                        </div>
                        <div className="flex items-center">
                          <Users className="w-3 h-3 mr-1" />
                          <span>{event.club_name}</span>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {/* No Results */}
            {searchResults.clubs.length === 0 &&
              searchResults.students.length === 0 &&
              searchResults.events.length === 0 && (
                <EmptyState className="text-center py-12">
                  <Search className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500 text-lg">No results found for "{searchQuery}"</p>
                  <p className="text-gray-400 text-sm mt-2">
                    Try different keywords or check your spelling
                  </p>
                </EmptyState>
              )}
          </div>
        )}

        {!searchQuery && (
          <EmptyState className="text-center py-12">
            <Search className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">Start typing to search</p>
            <p className="text-gray-400 text-sm mt-2">Search across clubs, students, and events</p>
          </EmptyState>
        )}
      </motion.div>
    </motion.div>
  );
  const active = useTabActive();
  if (!active) return null;
  return renderSearch();
}
