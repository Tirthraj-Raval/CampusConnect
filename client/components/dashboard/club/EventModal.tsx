'use client';

import { Modal } from '../shared/Modal';
import { FormField } from '../shared/FormField';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import SafeHtml from '../../SafeHtml';
import type { Event } from './types';
import { apiFetch, API_BASE } from '../../../lib/api/http';
import { useDashboard } from './context';

export default function EventModal() {
  const {
    isEventModalOpen,
    setIsEventModalOpen,
    selectedEvent,
    setSelectedEvent,
    clubId,
    showSuccessToast,
    fetchData,
    showErrorToast,
  } = useDashboard();
  const [newEvent, setNewEvent] = useState<Partial<Event>>({
    title: '',
    description: '',
    event_date: '',
    time: '',
    location: '',
    max_capacity: 0,
    status: 'Draft',
    poster_url: '',
  });

  const handleCreateEvent = async (eventData: Partial<Event>) => {
    try {
      console.log('Event Data received:', eventData);
      const res = await apiFetch(`${API_BASE}/api/club/${clubId}/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(eventData),
      });

      if (res.ok) {
        showSuccessToast('Event created successfully');
        fetchData();
        setIsEventModalOpen(false);
        setNewEvent({
          title: '',
          description: '',
          event_date: '',
          time: '',
          location: '',
          max_capacity: 0,
          status: 'Draft',
          poster_url: '',
        });
      } else {
        showErrorToast('Failed to create event');
      }
    } catch (error) {
      console.error('Error creating event:', error);
      showErrorToast('Failed to create event');
    }
  };

  const handleEditEvent = async (eventId: string, eventData: Partial<Event>) => {
    try {
      const res = await apiFetch(`${API_BASE}/api/club/${clubId}/events/${eventId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(eventData),
      });

      if (res.ok) {
        showSuccessToast('Event updated successfully');
        fetchData();
        setIsEventModalOpen(false);
        setSelectedEvent(null);
      } else {
        showErrorToast('Failed to update event');
      }
    } catch (error) {
      console.error('Error updating event:', error);
      showErrorToast('Failed to update event');
    }
  };
  return (
    <AnimatePresence>
      {isEventModalOpen && (
        <Modal
          backdrop={{
            initial: { opacity: 0 },
            animate: { opacity: 1 },
            exit: { opacity: 0 },
            className:
              'fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4',
            onClick: () => setIsEventModalOpen(false),
          }}
          panel={{
            initial: { scale: 0.8, opacity: 0 },
            animate: { scale: 1, opacity: 1 },
            exit: { scale: 0.8, opacity: 0 },
            onClick: (e) => e.stopPropagation(),
            className: 'bg-white rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto',
          }}
        >
          <h3 className="text-2xl font-bold text-gray-800 mb-6">
            {selectedEvent ? 'Edit Event' : 'Create New Event'}
          </h3>

          <div className="space-y-4">
            <FormField
              label={<>Event Title</>}
              labelProps={{ className: 'block text-sm font-medium text-gray-700 mb-2' }}
            >
              <input
                type="text"
                value={selectedEvent ? selectedEvent.title : newEvent.title}
                onChange={(e) => {
                  if (selectedEvent) {
                    setSelectedEvent({ ...selectedEvent, title: e.target.value });
                  } else {
                    setNewEvent({ ...newEvent, title: e.target.value });
                  }
                }}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </FormField>

            <FormField
              label={<>Description</>}
              labelProps={{ className: 'block text-sm font-medium text-gray-700 mb-2' }}
            >
              <textarea
                value={selectedEvent ? selectedEvent.description : newEvent.description}
                onChange={(e) => {
                  if (selectedEvent) {
                    setSelectedEvent({ ...selectedEvent, description: e.target.value });
                  } else {
                    setNewEvent({ ...newEvent, description: e.target.value });
                  }
                }}
                rows={4}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </FormField>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                label={<>Date</>}
                labelProps={{ className: 'block text-sm font-medium text-gray-700 mb-2' }}
              >
                <input
                  type="date"
                  value={selectedEvent ? selectedEvent.event_date : newEvent.event_date}
                  onChange={(e) => {
                    if (selectedEvent) {
                      setSelectedEvent({ ...selectedEvent, event_date: e.target.value });
                    } else {
                      setNewEvent({ ...newEvent, event_date: e.target.value });
                    }
                  }}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </FormField>

              <FormField
                label={<>Time</>}
                labelProps={{ className: 'block text-sm font-medium text-gray-700 mb-2' }}
              >
                <input
                  type="time"
                  value={selectedEvent ? selectedEvent.time : newEvent.time}
                  onChange={(e) => {
                    if (selectedEvent) {
                      setSelectedEvent({ ...selectedEvent, time: e.target.value });
                    } else {
                      setNewEvent({ ...newEvent, time: e.target.value });
                    }
                  }}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </FormField>
            </div>

            <FormField
              label={<>Location</>}
              labelProps={{ className: 'block text-sm font-medium text-gray-700 mb-2' }}
            >
              <input
                type="text"
                value={selectedEvent ? selectedEvent.location : newEvent.location}
                onChange={(e) => {
                  if (selectedEvent) {
                    setSelectedEvent({ ...selectedEvent, location: e.target.value });
                  } else {
                    setNewEvent({ ...newEvent, location: e.target.value });
                  }
                }}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </FormField>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                label={<>Max Capacity</>}
                labelProps={{ className: 'block text-sm font-medium text-gray-700 mb-2' }}
              >
                <input
                  type="number"
                  value={selectedEvent ? selectedEvent.max_capacity : newEvent.max_capacity}
                  onChange={(e) => {
                    const value = parseInt(e.target.value) || 0;
                    if (selectedEvent) {
                      setSelectedEvent({ ...selectedEvent, max_capacity: value });
                    } else {
                      setNewEvent({ ...newEvent, max_capacity: value });
                    }
                  }}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </FormField>

              <FormField
                label={<>Status</>}
                labelProps={{ className: 'block text-sm font-medium text-gray-700 mb-2' }}
              >
                <select
                  value={selectedEvent ? selectedEvent.status : newEvent.status}
                  onChange={(e) => {
                    const value = e.target.value as
                      'Draft' | 'Published' | 'Completed' | 'Cancelled';
                    if (selectedEvent) {
                      setSelectedEvent({ ...selectedEvent, status: value });
                    } else {
                      setNewEvent({ ...newEvent, status: value });
                    }
                  }}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="Draft">Draft</option>
                  <option value="Published">Published</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </FormField>
            </div>

            <FormField
              label={<>Poster URL</>}
              labelProps={{ className: 'block text-sm font-medium text-gray-700 mb-2' }}
            >
              <input
                type="url"
                value={selectedEvent ? selectedEvent.poster_url || '' : newEvent.poster_url || ''}
                onChange={(e) => {
                  if (selectedEvent) {
                    setSelectedEvent({ ...selectedEvent, poster_url: e.target.value });
                  } else {
                    setNewEvent({ ...newEvent, poster_url: e.target.value });
                  }
                }}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </FormField>

            <FormField
              label={<>Custom HTML</>}
              labelProps={{ className: 'block text-sm font-medium text-gray-700 mb-2' }}
            >
              <textarea
                rows={6}
                placeholder="Paste custom HTML here..."
                value={selectedEvent ? selectedEvent.custom_html || '' : newEvent.custom_html || ''}
                onChange={(e) => {
                  if (selectedEvent) {
                    setSelectedEvent({ ...selectedEvent, custom_html: e.target.value });
                  } else {
                    setNewEvent({ ...newEvent, custom_html: e.target.value });
                  }
                }}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
              />
            </FormField>

            <FormField
              className="mt-4"
              label={<>Live HTML Preview</>}
              labelProps={{ className: 'block text-sm font-medium text-gray-700 mb-2' }}
            >
              <div className="border border-gray-300 rounded-lg p-4 bg-white">
                <SafeHtml
                  className="prose max-w-none"
                  html={
                    selectedEvent ? selectedEvent.custom_html || '' : newEvent.custom_html || ''
                  }
                />
              </div>
            </FormField>

            <div className="flex space-x-4 pt-4">
              <motion.button
                onClick={() => setIsEventModalOpen(false)}
                className="flex-1 px-6 py-3 bg-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-400 transition-colors"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                Cancel
              </motion.button>
              <motion.button
                onClick={() => {
                  if (selectedEvent) {
                    handleEditEvent(selectedEvent.id, {
                      title: selectedEvent.title,
                      description: selectedEvent.description,
                      event_date: selectedEvent.event_date,
                      time: selectedEvent.time,
                      location: selectedEvent.location,
                      max_capacity: selectedEvent.max_capacity,
                      status: selectedEvent.status,
                      poster_url: selectedEvent.poster_url,
                      custom_html: selectedEvent.custom_html,
                    });
                  } else {
                    handleCreateEvent(newEvent);
                  }
                }}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-500 to-indigo-500 text-white rounded-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                {selectedEvent ? 'Update Event' : 'Create Event'}
              </motion.button>
            </div>
          </div>
        </Modal>
      )}
    </AnimatePresence>
  );
}
