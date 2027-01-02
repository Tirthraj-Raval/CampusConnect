'use client';

import { Modal } from '../shared/Modal';
import { FormField } from '../shared/FormField';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import PageEditor from '../../templates/PageEditor';
import type { Event } from './types';
import { apiFetch, API_BASE } from '../../../lib/api/http';
import { useDashboard } from './context';
import RegistrationSettings, {
  emptyRegistration,
  registrationPayload,
  type RegistrationDraft,
} from '../../forms/RegistrationSettings';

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
  const [registration, setRegistration] = useState<RegistrationDraft>(emptyRegistration);
  const [regLoading, setRegLoading] = useState(false);
  const [responseCount, setResponseCount] = useState(0);
  const editingId = selectedEvent?.id;

  // Load the registration settings and questions of the event being edited.
  // Saving waits for this, so a half-loaded form can never overwrite the real one.
  useEffect(() => {
    if (!isEventModalOpen) return;
    if (!editingId || !selectedEvent) {
      setRegistration(emptyRegistration());
      setResponseCount(0);
      return;
    }
    let cancelled = false;
    setRegistration({
      registration_type: selectedEvent.registration_type || 'one_click',
      fields: [],
      fee_amount: selectedEvent.fee_amount ? String(Number(selectedEvent.fee_amount)) : '',
      payment_qr_url: selectedEvent.payment_qr_url || null,
      payment_instructions: selectedEvent.payment_instructions || '',
    });
    setRegLoading(true);
    Promise.all([
      apiFetch(`${API_BASE}/api/club/events/${editingId}/registration-form`),
      apiFetch(`${API_BASE}/api/clubs/${clubId}/registrations?eventId=${editingId}&status=confirmed`),
    ])
      .then(async ([formRes, countRes]) => {
        if (cancelled) return;
        if (formRes.ok) {
          const data = await formRes.json();
          setRegistration((r) => ({ ...r, fields: data.fields || [] }));
        }
        if (countRes.ok) {
          const data = await countRes.json();
          setResponseCount(Object.values(data.counts as Record<string, number>).reduce((a, b) => a + b, 0));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setRegLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // Reload only when a different event is opened, not on every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEventModalOpen, editingId, clubId]);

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
        setRegistration(emptyRegistration());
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
        const data = await res.json().catch(() => null);
        showErrorToast(data?.error || 'Failed to create event');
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
        const data = await res.json().catch(() => null);
        showErrorToast(data?.error || 'Failed to update event');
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
                value={(selectedEvent ? selectedEvent.title : newEvent.title) ?? ''}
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
                value={(selectedEvent ? selectedEvent.description : newEvent.description) ?? ''}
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
                  value={(selectedEvent ? selectedEvent.event_date : newEvent.event_date) ?? ''}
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
                  value={(selectedEvent ? selectedEvent.time : newEvent.time) ?? ''}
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
                value={(selectedEvent ? selectedEvent.location : newEvent.location) ?? ''}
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

            <div>
              <span className="block text-sm font-medium text-gray-700 mb-2">Event page (optional)</span>
              <p className="text-xs text-gray-500 mb-3">
                Shown to students under the event details. Pick a template; the title, date and venue fill in
                automatically from the fields above.
              </p>
              <PageEditor
                kind="event"
                compact
                clubId={clubId}
                event={selectedEvent ?? newEvent}
                value={(selectedEvent ? selectedEvent.custom_html : newEvent.custom_html) || ''}
                onChange={(html) => {
                  if (selectedEvent) {
                    setSelectedEvent({ ...selectedEvent, custom_html: html });
                  } else {
                    setNewEvent({ ...newEvent, custom_html: html });
                  }
                }}
              />
            </div>

            <div>
              <span className="block text-sm font-medium text-gray-700 mb-2">Registration</span>
              <RegistrationSettings
                clubId={clubId as string}
                value={registration}
                onChange={setRegistration}
                responseCount={responseCount}
                loading={regLoading}
              />
            </div>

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
                      ...registrationPayload(registration),
                    } as Partial<Event>);
                  } else {
                    handleCreateEvent({ ...newEvent, ...registrationPayload(registration) } as Partial<Event>);
                  }
                }}
                disabled={regLoading}
                className="flex-1 disabled:opacity-50 px-6 py-3 bg-gradient-to-r from-blue-500 to-indigo-500 text-white rounded-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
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
