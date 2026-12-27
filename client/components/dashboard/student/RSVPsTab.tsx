'use client';
import { useTabActive } from '../shared/RetainedTabs';
import { useNavigationActions } from '../shared/Navigation';

import { EmptyState } from '../shared/EmptyState';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Star, MessageSquare, Clock, MapPin, Bookmark } from 'lucide-react';
import { apiFetch, API_BASE } from '../../../lib/api/http';
import { useDashboard } from './context';

export default function RSVPsTab() {
  const { setActiveSection } = useNavigationActions();

  const {
    containerVariants,
    itemVariants,
    rsvps,
    cardVariants,
    fetchEventDetails,
    cancelRsvp,
    eventSearchQuery,
    setEventSearchQuery,
    setSelectedEvent,
    eventSearchResults,
    selectedEvent,
    setSearchQuery,
    setEventSearchResults,
    showSuccessToast,
    showErrorToast,
  } = useDashboard();
  const [feedback, setFeedback] = useState<any | null>(null);

  const [feedbackRating, setFeedbackRating] = useState(5);

  const [feedbackComment, setFeedbackComment] = useState('');

  const [getFeedbackEventId, setGetFeedbackEventId] = useState('');

  const submitFeedback = async () => {
    try {
      console.log('Feedback Event Id', selectedEvent?.id);
      const res = await apiFetch(`${API_BASE}/api/student/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event_id: Number(selectedEvent?.id),
          rating: feedbackRating,
          comment: feedbackComment,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        showSuccessToast(data.message);
        // feedbackEventId reset dropped along with the state itself — it was
        // written here and nowhere else, and never read.
        setFeedbackRating(5);
        setFeedbackComment('');
        setEventSearchQuery('');
        setEventSearchResults([]);
      } else {
        showErrorToast(data.error || 'Failed to submit feedback');
      }
    } catch (err) {
      console.error('Failed to submit feedback:', err);
      showErrorToast('Failed to submit feedback');
    }
  };

  const getFeedback = async (eventId: number) => {
    try {
      const res = await apiFetch(`${API_BASE}/api/student/feedback/${eventId}`, {});
      const data = await res.json();
      setFeedback(data);
    } catch (err) {
      console.error('Failed to get feedback:', err);
      showErrorToast('Failed to get feedback');
    }
  };

  const renderRSVPs = () => (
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
          <Bookmark className="w-8 h-8 text-green-500 mr-3" />
          My RSVPs
        </h2>

        {rsvps.length === 0 ? (
          <EmptyState className="text-center py-12">
            <Bookmark className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">No RSVPs found</p>
            <button
              onClick={() => setActiveSection('events')}
              className="mt-4 px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-full font-semibold hover:shadow-lg transition-all duration-300"
            >
              Browse Events
            </button>
          </EmptyState>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {rsvps.map((rsvp, index) => {
              const eventDate = new Date(rsvp.event_date);
              const now = new Date();
              const isUpcoming = eventDate > now;

              return (
                <motion.div
                  key={rsvp.id}
                  variants={cardVariants}
                  whileHover="hover"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: index * 0.1 }}
                  className={`${isUpcoming ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'} rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 border cursor-pointer`}
                  onClick={() => fetchEventDetails(rsvp.id.toString())}
                >
                  <div className="flex items-start justify-between mb-4">
                    <motion.div
                      className={`w-14 h-14 bg-gradient-to-r ${isUpcoming ? 'from-green-500 to-emerald-500' : 'from-gray-500 to-gray-600'} rounded-xl flex items-center justify-center text-white text-2xl shadow-lg`}
                      whileHover={{ rotate: [0, -10, 10, 0] }}
                      transition={{ duration: 0.5 }}
                    >
                      {isUpcoming ? '🎯' : '✅'}
                    </motion.div>
                    <span
                      className={`text-xs font-bold px-3 py-1 rounded-full ${
                        isUpcoming ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {isUpcoming ? 'Upcoming' : 'Completed'}
                    </span>
                  </div>

                  <h3 className="font-bold text-gray-800 mb-2 text-lg">{rsvp.title}</h3>
                  <p className="text-sm text-gray-600 mb-4">{rsvp.description}</p>

                  <div className="space-y-2">
                    <div className="flex items-center text-sm text-gray-500">
                      <Calendar className="w-4 h-4 mr-2" />
                      <span>{eventDate.toLocaleDateString()}</span>
                    </div>
                    <div className="flex items-center text-sm text-gray-500">
                      <Clock className="w-4 h-4 mr-2" />
                      <span>{eventDate.toLocaleTimeString()}</span>
                    </div>
                    <div className="flex items-center text-sm text-gray-500">
                      <MapPin className="w-4 h-4 mr-2" />
                      <span>{rsvp.location}</span>
                    </div>
                  </div>

                  <div className="mt-4 flex justify-between items-center">
                    <motion.button
                      className="text-sm bg-gradient-to-r from-green-500 to-emerald-500 text-white px-4 py-2 rounded-full font-bold shadow-md hover:shadow-lg transition-all duration-300"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        fetchEventDetails(rsvp.id.toString());
                      }}
                    >
                      View Details
                    </motion.button>

                    {isUpcoming && (
                      <motion.button
                        onClick={(e) => {
                          e.stopPropagation();
                          cancelRsvp(rsvp.id);
                        }}
                        className="text-sm bg-gradient-to-r from-red-500 to-red-600 text-white px-4 py-2 rounded-full font-bold shadow-md hover:shadow-lg transition-all duration-300"
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                      >
                        Cancel
                      </motion.button>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Feedback Section */}
        <motion.div className="mt-8 bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl p-6 border border-purple-200">
          <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
            <MessageSquare className="w-6 h-6 text-purple-500 mr-2" />
            Event Feedback
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Submit Feedback Section */}
            <div className="space-y-4">
              <h4 className="font-semibold text-gray-700">Submit Feedback</h4>

              {/* Autocomplete Search Input */}
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search Event by Title"
                  value={eventSearchQuery}
                  onChange={(e) => {
                    setEventSearchQuery(e.target.value);
                    setSelectedEvent(null);
                  }}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                />
                {eventSearchResults.length > 0 && !selectedEvent && (
                  <ul className="absolute z-10 bg-white border rounded-lg shadow-md mt-1 w-full max-h-48 overflow-y-auto">
                    {eventSearchResults.map((event) => (
                      <li
                        key={event.id}
                        onClick={() => {
                          setSelectedEvent(event);
                          setSearchQuery(event.title);
                          setEventSearchResults([]);
                        }}
                        className="px-4 py-2 cursor-pointer hover:bg-purple-100"
                      >
                        {event.title}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {selectedEvent && (
                <p className="text-sm text-purple-600">Selected Event: {selectedEvent.title}</p>
              )}

              <input
                type="number"
                value={feedbackRating}
                onChange={(e) => setFeedbackRating(Number(e.target.value))}
                min={1}
                max={5}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                placeholder="Rating (1-5)"
              />

              <textarea
                value={feedbackComment}
                onChange={(e) => setFeedbackComment(e.target.value)}
                placeholder="Your feedback..."
                rows={3}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
              />

              <motion.button
                onClick={submitFeedback}
                className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-2 rounded-lg font-semibold shadow-md hover:shadow-lg transition-all duration-300"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                Submit Feedback
              </motion.button>
            </div>

            {/* Get Feedback Section */}
            <div className="space-y-4">
              <h4 className="font-semibold text-gray-700">View Your Feedback</h4>
              <select
                value={getFeedbackEventId}
                onChange={(e) => {
                  setGetFeedbackEventId(e.target.value);
                  if (e.target.value) {
                    getFeedback(parseInt(e.target.value));
                  }
                }}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
              >
                <option value="">Select an event</option>
                {rsvps
                  .filter((rsvp) => new Date(rsvp.event_date) <= new Date())
                  .map((rsvp) => (
                    <option key={rsvp.id} value={rsvp.id}>
                      {rsvp.title} - {new Date(rsvp.event_date).toLocaleDateString()}
                    </option>
                  ))}
              </select>

              {feedback && (
                <div className="bg-white p-4 rounded-lg border border-gray-200">
                  <h5 className="font-semibold text-gray-800 mb-2">Your Feedback</h5>
                  <div className="flex items-center mb-2">
                    <div className="flex">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`w-5 h-5 ${i < feedback.rating ? 'text-yellow-500 fill-yellow-500' : 'text-gray-300'}`}
                        />
                      ))}
                    </div>
                    <span className="ml-2 text-sm text-gray-600">{feedback.rating}/5</span>
                  </div>
                  <p className="text-gray-700">{feedback.comment}</p>
                  <p className="text-xs text-gray-500 mt-2">
                    Submitted on: {new Date(feedback.submitted_at).toLocaleString()}
                  </p>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
  const active = useTabActive();
  if (!active) return null;
  return renderRSVPs();
}
