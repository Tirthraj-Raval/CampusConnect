'use client';

import { Modal } from '../shared/Modal';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import HtmlFrame from '../../HtmlFrame';
import MemberGallery from '../../committee/MemberGallery';
import { X, ArrowLeft } from 'lucide-react';
import { useDashboard } from './context';

export default function ClubDetailsModal() {
  const { selectedClub, isClubSubscribed, unsubscribeClub, subscribeClub } = useDashboard();
  const [showClubDetails, setShowClubDetails] = useState(false);

  const renderClubDetails = () => (
    <Modal
      backdrop={{
        initial: { opacity: 0, scale: 0.9 },
        animate: { opacity: 1, scale: 1 },
        className:
          'fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4',
      }}
      panel={{
        initial: { y: 50 },
        animate: { y: 0 },
        className:
          'bg-white rounded-3xl p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl',
      }}
    >
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-3xl font-bold text-gray-800">{selectedClub?.name}</h2>
        <motion.button
          onClick={() => setShowClubDetails(false)}
          className="w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center transition-colors"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
        >
          <X className="w-5 h-5 text-gray-600" />
        </motion.button>
      </div>

      {selectedClub && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="flex items-center space-x-4">
                <img
                  src={selectedClub.logo_url || '/placeholder.svg'}
                  alt={selectedClub.name}
                  className="w-20 h-20 object-contain rounded-xl shadow-lg"
                />
                <div>
                  <h3 className="text-2xl font-bold text-gray-800">{selectedClub.name}</h3>
                  <p className="text-gray-600">{selectedClub.description}</p>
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
                onClick={() => setShowClubDetails(false)}
                className="w-full bg-gradient-to-r from-gray-500 to-gray-600 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <ArrowLeft className="w-5 h-5 mr-2" />
                Back to Dashboard
              </motion.button>
            </div>
          </div>

          {/* More Info Section with Custom HTML */}
          {selectedClub.about_html && (
            <div className="mt-8">
              <motion.button
                onClick={() => {
                  const moreInfoSection = document.getElementById('club-more-info-section');
                  if (moreInfoSection) {
                    moreInfoSection.style.display =
                      moreInfoSection.style.display === 'none' ? 'block' : 'none';
                  }
                }}
                className="w-full bg-gradient-to-r from-purple-500 to-indigo-500 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-300 mb-4"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                More Info About This Club
              </motion.button>

              <div
                id="club-more-info-section"
                style={{ display: 'none' }}
                className="bg-gray-50 rounded-2xl p-6 border border-gray-200"
              >
                <HtmlFrame title={`About ${selectedClub.name}`} html={selectedClub.about_html} clubId={selectedClub.id} />
              </div>
            </div>
          )}

          <div className="mt-8">
            <MemberGallery clubId={selectedClub.id} aboutHtml={selectedClub.about_html} />
          </div>
        </div>
      )}
    </Modal>
  );
  return (
    <AnimatePresence>{showClubDetails && selectedClub && renderClubDetails()}</AnimatePresence>
  );
}
