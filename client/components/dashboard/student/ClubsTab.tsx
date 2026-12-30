'use client';
import { useTabActive } from '../shared/RetainedTabs';
import { useNavigationActions } from '../shared/Navigation';

import { EmptyState } from '../shared/EmptyState';

import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import HtmlFrame from '../../HtmlFrame';
import MemberGallery from '../../committee/MemberGallery';
import { Search, Users, ArrowLeft } from 'lucide-react';
import type { ClubSearchResult, Club } from './types';
import { apiFetch, API_BASE } from '../../../lib/api/http';
import { useDashboard } from './context';

export default function ClubsTab() {
  const { setActiveSection } = useNavigationActions();

  const {
    selectedClub,
    containerVariants,
    itemVariants,
    isClubSubscribed,
    subscriptions,
    unsubscribeClub,
    subscribeClub,
    clubs,
    cardVariants,
    setLoading,
    setSelectedClub,
  } = useDashboard();
  const [clubSearchQuery, setClubSearchQuery] = useState('');

  const [clubSearchResults, setClubSearchResults] = useState<ClubSearchResult[]>([]);

  const [showClubFullPage, setShowClubFullPage] = useState(false);

  const fetchClubSearchResults = useCallback(
    async (query: string) => {
      if (!query.trim()) {
        setClubSearchResults([]);
        return;
      }

      setLoading(true);
      try {
        const res = await apiFetch(
          `${API_BASE}/api/club/clubs/search?query=${encodeURIComponent(query.trim())}`,
          {},
        );
        const data = await res.json();
        setClubSearchResults(data);
      } catch (err) {
        console.error('Club search error:', err);
        setClubSearchResults([]);
      }
      setLoading(false);
    },
    [setClubSearchResults, setLoading],
  );

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      fetchClubSearchResults(clubSearchQuery);
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [clubSearchQuery, fetchClubSearchResults]);

  const handleExploreClub = (club: Club) => {
    setSelectedClub(club);
    setShowClubFullPage(true);
  };

  const renderClubs = () => {
    if (showClubFullPage && selectedClub) {
      return (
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
              <motion.button
                onClick={() => setShowClubFullPage(false)}
                className="flex items-center space-x-2 text-gray-600 hover:text-gray-800 transition-colors"
                whileHover={{ x: -4 }}
              >
                <ArrowLeft className="w-5 h-5" />
                <span className="font-semibold">Back to Clubs</span>
              </motion.button>
            </div>

            {/* Club Header */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
              <div className="lg:col-span-2 space-y-6">
                <div className="flex items-start space-x-6">
                  <motion.img
                    src={selectedClub.logo_url || '/placeholder.svg'}
                    alt={selectedClub.name}
                    className="w-32 h-32 object-contain rounded-2xl shadow-lg border border-gray-200"
                    whileHover={{ scale: 1.05 }}
                    transition={{ duration: 0.3 }}
                  />
                  <div className="flex-1">
                    <h1 className="text-4xl font-bold text-gray-800 mb-3">{selectedClub.name}</h1>
                    <p className="text-lg text-gray-600 mb-4">{selectedClub.description}</p>

                    <div className="flex items-center space-x-4">
                      <span
                        className={`px-4 py-2 rounded-full text-sm font-semibold ${
                          isClubSubscribed(selectedClub.id)
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {isClubSubscribed(selectedClub.id) ? '✓ Subscribed' : 'Not Subscribed'}
                      </span>
                      <div className="flex items-center text-sm text-gray-500">
                        <Users className="w-4 h-4 mr-1" />
                        <span>
                          {subscriptions.filter((s) => s.id === selectedClub.id).length} members
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                {isClubSubscribed(selectedClub.id) ? (
                  <motion.button
                    onClick={() => unsubscribeClub(selectedClub.id)}
                    className="w-full bg-gradient-to-r from-red-500 to-red-600 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    Unsubscribe from Club
                  </motion.button>
                ) : (
                  <motion.button
                    onClick={() => subscribeClub(selectedClub.id)}
                    className="w-full bg-gradient-to-r from-green-500 to-emerald-500 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    Subscribe to Club
                  </motion.button>
                )}

                <motion.button
                  onClick={() => setActiveSection('events')}
                  className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  View All Events
                </motion.button>
              </div>
            </div>

            {/* Club Details */}
            {selectedClub.about_html && (
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-6 border border-blue-200">
                <h3 className="text-xl font-bold text-gray-800 mb-4">About This Club</h3>
                <HtmlFrame title={`About ${selectedClub.name}`} html={selectedClub.about_html} clubId={selectedClub.id} />
              </div>
            )}

            <div className="bg-white rounded-2xl p-6 border border-gray-200 empty:hidden">
              <MemberGallery clubId={selectedClub.id} aboutHtml={selectedClub.about_html} />
            </div>
          </motion.div>
        </motion.div>
      );
    }

    return (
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
              <Users className="w-8 h-8 text-blue-500 mr-3" />
              Clubs & Communities
            </h2>

            <div className="flex items-center space-x-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  value={clubSearchQuery}
                  onChange={(e) => setClubSearchQuery(e.target.value)}
                  placeholder="Search clubs..."
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300"
                />
              </div>
            </div>
          </div>

          {/* Show search results if searching, otherwise show all clubs */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {(clubSearchQuery ? clubSearchResults : clubs).map((club, index) => {
              const isSubscribed = isClubSubscribed(club.id);

              return (
                <motion.div
                  key={club.id}
                  variants={cardVariants}
                  whileHover="hover"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: index * 0.1 }}
                  className={`${isSubscribed ? 'bg-blue-50 border-blue-200' : 'bg-white border-gray-200'} rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 border`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <motion.img
                      src={club.logo_url || '/placeholder.svg'}
                      alt={club.name}
                      className="w-16 h-16 object-contain rounded-xl shadow-md"
                      whileHover={{ scale: 1.1 }}
                      transition={{ duration: 0.3 }}
                    />
                    <span
                      className={`text-xs font-bold px-3 py-1 rounded-full ${
                        isSubscribed ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {isSubscribed ? 'Subscribed' : 'Available'}
                    </span>
                  </div>

                  <h3 className="font-bold text-gray-800 mb-2 text-lg">{club.name}</h3>
                  <p className="text-sm text-gray-600 mb-4 line-clamp-3">{club.description}</p>

                  <div className="flex justify-between items-center">
                    <motion.button
                      onClick={() => handleExploreClub(club)}
                      className="text-sm bg-gradient-to-r from-blue-500 to-indigo-500 text-white px-4 py-2 rounded-full font-bold shadow-md hover:shadow-lg transition-all duration-300"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      Explore
                    </motion.button>

                    {isSubscribed ? (
                      <motion.button
                        onClick={() => unsubscribeClub(club.id)}
                        className="text-sm bg-gradient-to-r from-red-500 to-red-600 text-white px-4 py-2 rounded-full font-bold shadow-md hover:shadow-lg transition-all duration-300"
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                      >
                        Unsubscribe
                      </motion.button>
                    ) : (
                      <motion.button
                        onClick={() => subscribeClub(club.id)}
                        className="text-sm bg-gradient-to-r from-green-500 to-emerald-500 text-white px-4 py-2 rounded-full font-bold shadow-md hover:shadow-lg transition-all duration-300"
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                      >
                        Subscribe
                      </motion.button>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>

          {clubSearchQuery && clubSearchResults.length === 0 && (
            <EmptyState className="text-center py-12">
              <Search className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">No clubs found for "{clubSearchQuery}"</p>
            </EmptyState>
          )}
        </motion.div>
      </motion.div>
    );
  };
  const active = useTabActive();
  if (!active) return null;
  return renderClubs();
}
