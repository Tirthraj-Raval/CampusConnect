'use client';

import { studentApi } from '../../../lib/api/student';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { io, type Socket } from 'socket.io-client';
import type { EventCapacity, Notification, Club, EventDetails } from './types';
import { apiFetch, API_BASE } from '../../../lib/api/http';

/** Error bodies ({ message }) must never replace a list, or .filter/.map crash. */
const asArray = <T,>(data: unknown): T[] => (Array.isArray(data) ? (data as T[]) : []);

export function useStudentDashboard() {
  const router = useRouter();
  const [student, setStudent] = useState<any>(null);

  const [subscriptions, setSubscriptions] = useState<any[]>([]);

  const [rsvps, setRsvps] = useState<any[]>([]);

  const [certificates, setCertificates] = useState<any[]>([]);

  const [updateName, setUpdateName] = useState('');

  const [updatePic, setUpdatePic] = useState('');

  const [allEvents, setAllEvents] = useState<any[]>([]);

  const [subscribedEvents, setSubscribedEvents] = useState<any[]>([]);

  const [events, setEvents] = useState<EventCapacity[]>([]);

  const socketRef = useRef<Socket | null>(null);

  const [notifications, setNotifications] = useState<any[]>([]);

  const [activityStatus, setActivityStatus] = useState<'Active' | 'Inactive'>('Inactive');

  const [searchQuery, setSearchQuery] = useState('');

  const [eventSearchQuery, setEventSearchQuery] = useState('');

  const [clubs, setClubs] = useState<Club[]>([]);

  const [selectedEvent, setSelectedEvent] = useState<EventDetails | null>(null);

  const [selectedClub, setSelectedClub] = useState<Club | null>(null);

  const [loading, setLoading] = useState(false);

  const [floatingNotifications, setFloatingNotifications] = useState<any[]>([]);

  const [eventSearchResults, setEventSearchResults] = useState<any[]>([]);

  const [showEventDetails, setShowEventDetails] = useState(false);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: {
        type: 'spring' as const,
        stiffness: 100,
      },
    },
  };

  const cardVariants = {
    hover: {
      y: -8,
      scale: 1.02,
      transition: {
        type: 'spring' as const,
        stiffness: 300,
      },
    },
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      // Check the session first. Logged-out visitors go to the login page and
      // new students finish onboarding, instead of every request below failing
      // (an error body in place of the notifications list crashed the page).
      const allowed = await fetchStudent();
      if (cancelled || !allowed) return;
      fetchSubscriptions();
      fetchRsvps();
      fetchCertificates();
      fetchAllEvents();
      fetchSubscribedEvents();
      fetchNotifications();
      fetchActivityStatus();
      fetchClubs();
      // /events/<id> (the {{event.register_url}} link) lands here with ?event=<id>.
      const linkedEvent = new URLSearchParams(window.location.search).get('event');
      if (linkedEvent && /^\d+$/.test(linkedEvent)) {
        window.history.replaceState(null, '', window.location.pathname);
        fetchEventDetails(linkedEvent);
      }
    })();
    return () => {
      cancelled = true;
    };
    // The summary toast used to be fired here too, but every fetch above is
    // async — at this point all four state arrays are still empty, so it
    // computed nothing. The dedicated effect below fires it once data arrives.
    // Runs once on mount; the fetch helpers are recreated every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const showInitialFloatingNotifications = useCallback(() => {
    const newNotifications = [];

    // Show unread notifications count
    const unreadCount = notifications.filter((n) => !n.read_at).length;
    if (unreadCount > 0) {
      newNotifications.push({
        id: 'initial-notifications',
        message: `${unreadCount} new notification${unreadCount > 1 ? 's' : ''}!`,
        type: 'info',
        emoji: '🔔',
        timestamp: new Date().toISOString(),
      });
    }

    // Show upcoming events count
    const upcomingEvents = rsvps.filter((rsvp) => new Date(rsvp.event_date) > new Date()).length;
    if (upcomingEvents > 0) {
      newNotifications.push({
        id: 'initial-events',
        message: `${upcomingEvents} upcoming event${upcomingEvents > 1 ? 's' : ''}!`,
        type: 'success',
        emoji: '🎯',
        timestamp: new Date().toISOString(),
      });
    }

    // Show recently joined clubs
    if (subscriptions.length > 0) {
      newNotifications.push({
        id: 'initial-clubs',
        message: `Connected to ${subscriptions.length} club${subscriptions.length > 1 ? 's' : ''}!`,
        type: 'success',
        emoji: '🎉',
        timestamp: new Date().toISOString(),
      });
    }

    // Show certificates earned
    if (certificates.length > 0) {
      newNotifications.push({
        id: 'initial-certificates',
        message: `${certificates.length} certificate${certificates.length > 1 ? 's' : ''} earned!`,
        type: 'success',
        emoji: '🏆',
        timestamp: new Date().toISOString(),
      });
    }
    setFloatingNotifications(newNotifications);

    // Remove them after 5 seconds each
    newNotifications.forEach((notif, index) => {
      setTimeout(
        () => {
          setFloatingNotifications((prev) => prev.filter((n) => n.id !== notif.id));
        },
        5000 + index * 1000,
      );
    });
  }, [notifications, rsvps, subscriptions, certificates]);

  const hasShownInitialSummary = useRef(false);

  useEffect(() => {
    if (hasShownInitialSummary.current) return;

    const hasAnyData =
      notifications.length > 0 ||
      rsvps.length > 0 ||
      subscriptions.length > 0 ||
      certificates.length > 0;

    if (!hasAnyData) return;

    hasShownInitialSummary.current = true;
    showInitialFloatingNotifications();
  }, [notifications, rsvps, subscriptions, certificates, showInitialFloatingNotifications]);

  useEffect(() => {
    if (!socketRef.current) {
      const socket = io(API_BASE, {
        // See the club dashboard for the full reasoning: keeping 'polling' in
        // the list preserves Socket.IO's fallback path, so a blocked WebSocket
        // handshake degrades to long-polling instead of silently killing every
        // live feature.
        transports: ['polling', 'websocket'],
        withCredentials: true,
        reconnection: true,
        reconnectionAttempts: Infinity,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        // Socket.IO's default connection timeout is 20s. The API is deployed on
        // a host that suspends idle containers, and a cold start regularly takes
        // longer than that — so the first connection after any idle period
        // failed with `timeout` before the backend had finished waking up. 45s
        // covers a cold start; the reconnection settings above cover anything
        // slower than that.
        timeout: 45000,
      });

      socket.on('connect_error', (err) => {
        // Non-fatal. Reconnection is enabled with unlimited attempts, so this
        // fires during backend cold starts and brief network drops and then
        // resolves itself. Logged as a warning rather than an error so a
        // self-healing condition doesn't read as a broken app.
        console.warn('[socket] connection error, retrying:', err.message);
      });

      socketRef.current = socket;
    }

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const socket = socketRef.current;
    // Wait for the profile check: student is only set once the visitor is a
    // logged-in, onboarded student, so these calls cannot fail with 401/403.
    if (!socket || !student?.id) return;

    const joinedEventIds: (string | number)[] = [];

    // Belt-and-suspenders: emit join_user_room once we know the student id,
    // in case the socket connected before the session cookie hydrated.
    if (student?.id) {
      socket.emit('join_user_room', student.id);
    }

    const fetchAndSubscribe = async () => {
      try {
        const res = await apiFetch(`${API_BASE}/api/student/event-capacity`, {});
        const data = asArray<EventCapacity>(await res.json());
        setEvents(data);

        // BUG fix: the original was `data ?? data.forEach(...)` which is a no-op
        // (`??` only evaluates the right side when `data` is nullish). It also
        // sent full room strings — the server prefixes the room name itself, so
        // clients must send bare IDs.
        joinedEventIds.length = 0;
        (Array.isArray(data) ? data : []).forEach((event: EventCapacity) => {
          socket.emit('join_event_room', event.eventId);
          joinedEventIds.push(event.eventId);
        });
      } catch (err) {
        console.error('Failed to fetch event capacities:', err);
      }
    };

    fetchAndSubscribe();

    // Re-subscribe after a reconnect.
    //
    // The server auto-joins `user_<id>` on every connection because that room is
    // derived from the session, but `event_<id>` rooms are joined by the client.
    // A dropped connection — laptop sleeping, a wifi blip, the dev server
    // restarting — therefore left the student in their personal room but in no
    // event rooms at all, so seat counters silently stopped updating until a
    // manual page refresh. Re-fetching here also picks up any change that
    // happened while the socket was down.
    const handleReconnect = () => {
      if (student?.id) {
        socket.emit('join_user_room', student.id);
      }
      fetchAndSubscribe();
    };

    socket.on('connect', handleReconnect);

    const rsvpHandler = (data: { eventId: number | string; currentCount: number }) => {
      console.log('📡 RSVP Update Received:', data);
      setEvents((prev) =>
        prev.map((ev) =>
          // Compare as strings deliberately. The server now normalises ids before
          // broadcasting, but an id that arrives over the wire as "12" must still
          // match local state holding 12 — a strict === between those two is
          // false, which is precisely why cancelling an RSVP used to leave the
          // seat counter stale until a manual refresh.
          String(ev.eventId) === String(data.eventId)
            ? { ...ev, currentCount: Number(data.currentCount) }
            : ev,
        ),
      );
    };

    const notificationHandler = (notification: any) => {
      console.log('🔔 New Notification received:', notification);
      setNotifications((prev) => [notification, ...prev]);

      const notificationId = `notif-${Date.now()}`;

      setFloatingNotifications((prev) => [
        ...prev,
        {
          id: notificationId,
          message: notification.message,
          type: 'notification',
          emoji: '🔔',
          timestamp: new Date().toISOString(),
        },
      ]);

      setTimeout(() => {
        setFloatingNotifications((prev) => prev.filter((n) => n.id !== notificationId));
      }, 5000);
    };

    socket.on('rsvp_update', rsvpHandler);
    socket.on('new_notification', notificationHandler);

    return () => {
      socket.off('connect', handleReconnect);
      socket.off('rsvp_update', rsvpHandler);
      socket.off('new_notification', notificationHandler);
      joinedEventIds.forEach((eventId) => {
        socket.emit('leave_event_room', eventId);
      });
    };
  }, [student?.id]);

  const fetchStudent = async (): Promise<boolean> => {
    try {
      const res = await studentApi.profile();
      if (res.status === 401 || res.status === 403) {
        router.replace('/student-login');
        return false;
      }
      const data = await res.json();
      if (data.onboarding_required) {
        router.replace('/onboarding/student');
        return false;
      }
      setStudent(data);
      setUpdateName(data.name || '');
      setUpdatePic(data.profile_pic || '');
      return true;
    } catch (err) {
      console.error('Failed to fetch student:', err);
      return true;
    }
  };

  const fetchSubscriptions = async () => {
    try {
      const res = await studentApi.subscriptions();
      const data = await res.json();
      setSubscriptions(asArray(data));
    } catch (err) {
      console.error('Failed to fetch subscriptions:', err);
    }
  };

  const subscribeClub = async (clubId: string) => {
    try {
      const res = await apiFetch(`${API_BASE}/api/student/subscriptions/${clubId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ club_id: clubId }),
      });
      const data = await res.json();
      if (res.ok) {
        showSuccessToast(data.message);
        fetchSubscriptions();
      } else {
        showErrorToast(data.error || 'Failed to subscribe');
      }
    } catch (err) {
      console.error('Failed to subscribe to club:', err);
      showErrorToast('Failed to subscribe to club');
    }
  };

  const unsubscribeClub = async (clubId: string) => {
    try {
      const res = await apiFetch(`${API_BASE}/api/student/subscriptions/${clubId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok) {
        showSuccessToast(data.message);
        fetchSubscriptions();
      } else {
        showErrorToast(data.error || 'Failed to unsubscribe');
      }
    } catch (err) {
      console.error('Failed to unsubscribe from club:', err);
      showErrorToast('Failed to unsubscribe from club');
    }
  };

  const fetchRsvps = async () => {
    try {
      const res = await apiFetch(`${API_BASE}/api/student/rsvps`, {});
      const data = await res.json();
      setRsvps(asArray(data));
    } catch (err) {
      console.error('Failed to fetch RSVPs:', err);
    }
  };

  const rsvpEvent = async (eventId: string) => {
    try {
      const res = await apiFetch(`${API_BASE}/api/student/rsvps`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event_id: Number(eventId) }),
      });

      const data = await res.json();

      if (!res.ok && data.code === 'FORM_REQUIRED') {
        // This event has a registration form: open it instead.
        showSuccessToast('This event has a short registration form');
        fetchEventDetails(String(eventId));
      } else if (!res.ok) {
        showErrorToast(data.error || 'RSVP failed');
      } else {
        showSuccessToast('RSVP successful!');
        fetchRsvps();
        // Prefer the authoritative count the server just computed inside its
        // transaction. Falling back to a local increment keeps the counter
        // responsive if an older server build omits the field.
        setEvents((prev) =>
          prev.map((event) =>
            String(event.eventId) === String(eventId)
              ? {
                  ...event,
                  currentCount:
                    typeof data.currentCount === 'number'
                      ? data.currentCount
                      : event.currentCount + 1,
                }
              : event,
          ),
        );
      }
    } catch (err) {
      console.error('Failed to RSVP to event:', err);
      showErrorToast('Failed to RSVP to event');
    }
  };

  const cancelRsvp = async (eventId: number) => {
    try {
      const res = await apiFetch(`${API_BASE}/api/student/rsvps/${eventId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok) {
        showSuccessToast(data.message);
        fetchRsvps();
        // Same reasoning as rsvpEvent: trust the server's post-transaction
        // count, and clamp the fallback at zero so a stale local value can
        // never render a negative seat count.
        setEvents((prev) =>
          prev.map((event) =>
            String(event.eventId) === String(eventId)
              ? {
                  ...event,
                  currentCount:
                    typeof data.currentCount === 'number'
                      ? data.currentCount
                      : Math.max(0, event.currentCount - 1),
                }
              : event,
          ),
        );
      } else {
        showErrorToast(data.error || 'Failed to cancel RSVP');
      }
    } catch (err) {
      console.error('Failed to cancel RSVP:', err);
      showErrorToast('Failed to cancel RSVP');
    }
  };

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (eventSearchQuery.trim().length > 0) {
        apiFetch(
          `${API_BASE}/api/club/events/search?query=${encodeURIComponent(eventSearchQuery)}`,
          {},
        )
          .then((res) => res.json())
          .then((data) => setEventSearchResults(data))
          .catch((err) => console.error('Search error:', err));
      } else {
        setEventSearchResults([]);
      }
    }, 300);
    return () => clearTimeout(delayDebounceFn);
  }, [eventSearchQuery]);

  const fetchCertificates = async () => {
    try {
      const res = await apiFetch(`${API_BASE}/api/student/certificates`, {});
      const data = await res.json();
      console.log('Certificates fetched:', data);
      setCertificates(asArray(data));
    } catch (err) {
      console.error('Failed to fetch certificates:', err);
    }
  };

  const fetchAllEvents = async () => {
    try {
      const res = await apiFetch(`${API_BASE}/api/club/events/all`);
      const data = await res.json();
      setAllEvents(asArray(data));
    } catch (err) {
      console.error('Failed to fetch all events:', err);
    }
  };

  const fetchEventDetails = async (eventId: string) => {
    try {
      const res = await apiFetch(`${API_BASE}/api/club/events/${eventId}`, {});
      if (!res.ok) {
        showErrorToast(res.status === 404 ? 'That event is not available' : 'Failed to fetch event details');
        return;
      }
      const data = await res.json();
      setSelectedEvent(data);
      setShowEventDetails(true);
    } catch (err) {
      console.error('Failed to fetch event details:', err);
      showErrorToast('Failed to fetch event details');
    }
  };

  const fetchSubscribedEvents = async () => {
    try {
      const res = await apiFetch(`${API_BASE}/api/student/subscriptions/events`, {});
      const data = await res.json();
      setSubscribedEvents(asArray(data));
    } catch (err) {
      console.error('Failed to fetch subscribed events:', err);
    }
  };

  const fetchActivityStatus = async () => {
    try {
      const res = await apiFetch(`${API_BASE}/api/student/activity-status`, {});
      const data = await res.json();
      setActivityStatus(data.active ? 'Active' : 'Inactive');
    } catch (err) {
      console.error('Failed to fetch activity status:', err);
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await studentApi.notifications();
      const data: Notification[] = await res.json();
      setNotifications(asArray<Notification>(data));
    } catch (err) {
      console.error('Failed to fetch notifications', err);
    }
  };

  const fetchClubs = async () => {
    try {
      const res = await apiFetch(`${API_BASE}/api/club/`, {});
      const data = await res.json();
      setClubs(asArray(data?.clubs ?? data));
    } catch (err) {
      console.error('Error fetching clubs:', err);
    }
  };

  const [toasts, setToasts] = useState<any[]>([]);

  const showSuccessToast = (message: string) => {
    const id = Date.now();
    const toast = { id, message, type: 'success' };
    setToasts((prev) => [...prev, toast]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  };

  const showErrorToast = (message: string) => {
    const id = Date.now();
    const toast = { id, message, type: 'error' };
    setToasts((prev) => [...prev, toast]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  };

  const getStats = () => {
    const totalEvents = allEvents.length;
    const myRsvps = rsvps.length;
    const mySubscriptions = subscriptions.length;
    const myCertificates = certificates.length;
    const unreadNotifications = notifications?.filter((n) => !n.read_at).length;

    return {
      totalEvents,
      myRsvps,
      mySubscriptions,
      myCertificates,
      unreadNotifications,
    };
  };

  const isEventRSVPed = (eventId: string | number) => {
    return rsvps.some((rsvp) => rsvp.id.toString() === eventId.toString());
  };

  const isClubSubscribed = (clubId: string) => {
    return subscriptions.some((sub) => sub.id === clubId);
  };
  return {
    student,
    setStudent,
    subscriptions,
    rsvps,
    certificates,
    updateName,
    setUpdateName,
    updatePic,
    setUpdatePic,
    allEvents,
    subscribedEvents,
    events,
    notifications,
    setNotifications,
    activityStatus,
    searchQuery,
    setSearchQuery,
    eventSearchQuery,
    setEventSearchQuery,
    clubs,
    selectedEvent,
    setSelectedEvent,
    selectedClub,
    setSelectedClub,
    loading,
    setLoading,
    floatingNotifications,
    setFloatingNotifications,
    eventSearchResults,
    setEventSearchResults,
    showEventDetails,
    setShowEventDetails,
    containerVariants,
    itemVariants,
    cardVariants,
    subscribeClub,
    unsubscribeClub,
    rsvpEvent,
    cancelRsvp,
    fetchRsvps,
    fetchEventDetails,
    toasts,
    showSuccessToast,
    showErrorToast,
    getStats,
    isEventRSVPed,
    isClubSubscribed,
  };
}
