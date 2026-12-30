'use client';

import { Modal } from '../shared/Modal';

import { motion, AnimatePresence } from 'framer-motion';
import HtmlFrame from '../../HtmlFrame';
import { X, ArrowLeft, Info } from 'lucide-react';
import { useDashboard } from './context';

export default function EventDetailsModal() {
  const {
    showEventDetails,
    selectedEvent,
    setShowEventDetails,
    isEventRSVPed,
    cancelRsvp,
    rsvpEvent,
  } = useDashboard();
  const renderEventDetails = () => (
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
        <h2 className="text-3xl font-bold text-gray-800">{selectedEvent?.title}</h2>
        <motion.button
          onClick={() => setShowEventDetails(false)}
          className="w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center transition-colors"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
        >
          <X className="w-5 h-5 text-gray-600" />
        </motion.button>
      </div>

      {selectedEvent && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold text-gray-700 mb-2">Description</h3>
                <p className="text-gray-600">{selectedEvent.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold text-gray-700 mb-1">Date</h4>
                  <p className="text-gray-600">
                    {selectedEvent.date || selectedEvent.event_date
                      ? new Date(
                          selectedEvent.date ?? selectedEvent.event_date ?? '',
                        ).toLocaleDateString()
                      : 'N/A'}
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-700 mb-1">Time</h4>
                  <p className="text-gray-600">
                    {new Date(
                      selectedEvent.date ?? selectedEvent.event_date ?? '',
                    ).toLocaleTimeString()}
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-700 mb-1">Location</h4>
                  <p className="text-gray-600">{selectedEvent.location}</p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-700 mb-1">Max Capacity</h4>
                  <p className="text-gray-600">{selectedEvent.max_capacity}</p>
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-gray-700 mb-1">Created By</h4>
                <p className="text-gray-600">{selectedEvent.created_by}</p>
              </div>

              <div>
                <h4 className="font-semibold text-gray-700 mb-1">Status</h4>
                <span
                  className={`px-3 py-1 rounded-full text-sm font-semibold ${
                    selectedEvent.status === 'published'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {selectedEvent.status}
                </span>
              </div>
            </div>

            <div className="space-y-4">
              {isEventRSVPed(selectedEvent.id) ? (
                <motion.button
                  onClick={() => cancelRsvp(parseInt(selectedEvent.id))}
                  className="w-full bg-gradient-to-r from-red-500 to-red-600 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  Cancel RSVP
                </motion.button>
              ) : (
                <motion.button
                  onClick={() => rsvpEvent(selectedEvent.id)}
                  className="w-full bg-gradient-to-r from-emerald-500 to-sky-500 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  RSVP to Event
                </motion.button>
              )}

              <motion.button
                onClick={() => {
                  setShowEventDetails(false);
                  // Show custom HTML in next section
                  setTimeout(() => {
                    setShowEventDetails(true);
                  }, 100);
                }}
                className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Info className="w-5 h-5 mr-2" />
                More Info
              </motion.button>
            </div>
          </div>

          {selectedEvent.custom_html && (
            <div className="mt-8">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-gray-800">Event Details</h3>
                <motion.button
                  onClick={() => setShowEventDetails(false)}
                  className="bg-gradient-to-r from-gray-500 to-gray-600 text-white px-4 py-2 rounded-lg font-semibold flex items-center"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Dashboard
                </motion.button>
              </div>
              <div className="bg-gray-50 rounded-2xl p-6 border border-gray-200">
                <HtmlFrame
                  title={`${selectedEvent.title} details`}
                  html={selectedEvent.custom_html}
                  clubId={selectedEvent.club_id}
                  event={selectedEvent}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
  return (
    <AnimatePresence>{showEventDetails && selectedEvent && renderEventDetails()}</AnimatePresence>
  );
}
