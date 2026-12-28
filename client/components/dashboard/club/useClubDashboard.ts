'use client';

import { clubApi } from '../../../lib/api/club';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { io, type Socket } from 'socket.io-client';
import type {
  User as ClubMember,
  Event,
  Certificate,
  Feedback,
  Subscription,
  Analytics,
  ClubData,
  RSVP,
  Toast,
} from './types';
import { apiFetch, API_BASE } from '../../../lib/api/http';

export function useClubDashboard() {
  const params = useParams();
  const router = useRouter();

  const clubId = params?.club_id as string;

  const socketRef = useRef<Socket | null>(null);

  const [loading, setLoading] = useState(true);

  const [toasts, setToasts] = useState<Toast[]>([]);

  const [floatingNotifications, setFloatingNotifications] = useState<any[]>([]);

  const [clubData, setClubData] = useState<ClubData | null>(null);

  const [committee, setCommittee] = useState<ClubMember[]>([]);

  const [events, setEvents] = useState<Event[]>([]);

  const [certificates, setCertificates] = useState<Certificate[]>([]);

  const [feedback, setFeedback] = useState<Feedback[]>([]);

  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);

  const [analytics, setAnalytics] = useState<Analytics | null>(null);

  const [rsvps, setRsvps] = useState<RSVP[]>([]);

  const [isEventModalOpen, setIsEventModalOpen] = useState(false);

  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);

  const [isCertModalOpen, setIsCertModalOpen] = useState(false);

  const [isNotificationModalOpen, setIsNotificationModalOpen] = useState(false);

  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);

  const [selectedCommitteeMember, setSelectedCommitteeMember] = useState<ClubMember | null>(null);

  const [isEditingCommitteeMember, setIsEditingCommitteeMember] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');

  const [searchTerm, setSearchTerm] = useState('');

  const [suggestions, setSuggestions] = useState<ClubMember[]>([]);

  const [selectedEventId, setSelectedEventId] = useState('');

  const [matchingUsers, setMatchingUsers] = useState<ClubMember[]>([]);

  const [clubSettings, setClubSettings] = useState({
    name: '',
    description: '',
    logo_url: '',
    about_html: '',
  });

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

  const showSuccessToast = (message: string) => {
    const id = Date.now().toString();
    const newToast = { id, message, type: 'success' as const };
    setToasts((prev) => [...prev, newToast]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const showErrorToast = (message: string) => {
    const id = Date.now().toString();
    const newToast = { id, message, type: 'error' as const };
    setToasts((prev) => [...prev, newToast]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const fetchData = useCallback(
    async ({ silent = false }: { silent?: boolean } = {}) => {
      if (!clubId) return;
      if (!silent) setLoading(true);
      try {
        const [
          clubRes,
          committeeRes,
          eventsRes,
          certificatesRes,
          feedbackRes,
          subscriptionsRes,
          analyticsRes,
          rsvpsRes,
        ] = await Promise.all([
          clubApi.details(clubId),
          clubApi.committee(clubId),
          clubApi.events(clubId),
          clubApi.certificates(clubId),
          clubApi.feedback(clubId),
          clubApi.subscriptions(clubId),
          clubApi.analytics(clubId),
          clubApi.rsvps(clubId),
        ]);

        // The club details endpoint is public, so a signed-out visitor (or
        // another club) only shows up as 401/403 on the owner-only calls.
        if (committeeRes.status === 401 || committeeRes.status === 403) {
          router.replace('/club-login');
          return;
        }

        if (clubRes.ok) {
          const club = await clubRes.json();
          setClubData(club);
          setClubSettings({
            name: club.name || '',
            description: club.description || '',
            logo_url: club.logo_url || '',
            about_html: club.about_html || '',
          });
        }

        if (committeeRes.ok) {
          const committeeData = await committeeRes.json();
          setCommittee(committeeData);
        }

        if (eventsRes.ok) {
          const eventsData = await eventsRes.json();
          setEvents(eventsData);
        }

        if (certificatesRes.ok) {
          const certificatesData = await certificatesRes.json();
          setCertificates(certificatesData);
        }

        if (feedbackRes.ok) {
          const feedbackData = await feedbackRes.json();
          setFeedback(feedbackData);
        }

        if (subscriptionsRes.ok) {
          const subscriptionsData = await subscriptionsRes.json();
          setSubscriptions(subscriptionsData);
        }

        if (analyticsRes.ok) {
          const analyticsData = await analyticsRes.json();
          setAnalytics(analyticsData);
        }

        if (rsvpsRes.ok) {
          const rsvpsData = await rsvpsRes.json();
          setRsvps(rsvpsData);
        }
      } catch (error) {
        console.error('Fetch error:', error);
        // Don't interrupt the user with an error toast for a background refresh
        // that failed — the data on screen is still valid, just slightly stale,
        // and the next event will retry.
        if (!silent) {
          showErrorToast('Failed to load dashboard data');
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [clubId, router],
  );

  useEffect(() => {
    // Guarded here rather than by an early return at the top of the component,
    // so that the hook itself always runs and hook order stays stable.
    if (!clubId) return;

    // Initial load: this one DOES show the spinner.
    fetchData();

    // Coalesce bursts of socket events into a single background refresh.
    //
    // Each refresh hits eight endpoints. During a popular event dozens of
    // students can RSVP within a few seconds, and firing a full refetch per
    // event would put the dashboard into a permanent request storm. A short
    // trailing debounce collapses a burst into one refresh once it settles.
    let refreshTimer: ReturnType<typeof setTimeout> | null = null;
    const scheduleSilentRefresh = () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        refreshTimer = null;
        fetchData({ silent: true });
      }, 400);
    };

    // Initialize WebSocket
    if (!socketRef.current) {
      const socket = io(API_BASE, {
        // Deliberately NOT locked to ['websocket'].
        //
        // Socket.IO's default is to connect over HTTP long-polling and then
        // upgrade to a raw WebSocket. Forcing websocket-only removes that
        // fallback, so anywhere the WebSocket handshake is blocked — corporate
        // or campus proxies, some browser extensions, certain TLS-terminating
        // load balancers — the socket silently never connects and every live
        // feature dies with nothing logged. Keeping polling in the list means
        // the connection degrades instead of failing.
        transports: ['polling', 'websocket'],
        withCredentials: true,
        reconnection: true,
        reconnectionAttempts: Infinity,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        // Socket.IO's default connection timeout is 20s, which is shorter than
        // a cold start on a host that suspends idle containers. The result was
        // that the first connection after any idle period reliably failed with
        // `timeout` while the backend was still waking up. 45s covers a cold
        // start; the reconnection settings above cover anything slower.
        timeout: 45000,
      });
      socketRef.current = socket;

      // Surface handshake failures. Without this a broken socket layer looks
      // identical to "nothing is happening yet". Warning rather than error:
      // reconnection is unlimited, so this is a transient, self-healing state.
      socket.on('connect_error', (err) => {
        console.warn('[socket] connection error, retrying:', err.message);
      });

      // Join club room for real-time updates. Send the bare id — the server
      // owns the room name (`club_<id>`). The server also auto-joins this room
      // on connect based on the club-account session, so this is really just
      // a legacy safety net.
      socket.emit('join_club_room', clubId);

      // Re-join and re-sync after a reconnect. The `hasConnectedOnce` flag keeps
      // the very first 'connect' from triggering a refresh, since the explicit
      // fetchData() above has already just run.
      let hasConnectedOnce = false;
      socket.on('connect', () => {
        socket.emit('join_club_room', clubId);
        if (hasConnectedOnce) {
          // Anything that happened while the socket was down was missed, so
          // pull fresh data rather than waiting for the next live event.
          scheduleSilentRefresh();
        }
        hasConnectedOnce = true;
      });

      // Listen for real-time updates. All of these refresh silently — a live
      // update must never blank the dashboard out behind a spinner.
      socket.on('rsvp_update', () => {
        scheduleSilentRefresh();
      });

      socket.on('new_subscription', (data: any) => {
        setFloatingNotifications((prev) => [
          ...prev,
          {
            id: `sub-${Date.now()}`,
            message: `New subscriber: ${data.user_name}`,
            type: 'success',
            emoji: '🎉',
            timestamp: new Date().toISOString(),
          },
        ]);
        scheduleSilentRefresh();
      });

      // Counterpart to new_subscription. Without this the subscriber figure
      // only ever climbed during a session and had to be reloaded to fall.
      socket.on('subscription_removed', () => {
        scheduleSilentRefresh();
      });

      socket.on('new_feedback', (data: any) => {
        setFloatingNotifications((prev) => [
          ...prev,
          {
            id: `feedback-${Date.now()}`,
            message: `New feedback for ${data.event_title}`,
            type: 'info',
            emoji: '💬',
            timestamp: new Date().toISOString(),
          },
        ]);
        scheduleSilentRefresh();
      });
    }

    return () => {
      // Cancel any pending debounced refresh, otherwise it fires after unmount
      // and calls setState on a component that no longer exists.
      if (refreshTimer) clearTimeout(refreshTimer);

      if (socketRef.current) {
        socketRef.current.emit('leave_club_room', clubId);
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [clubId, fetchData]);

  useEffect(() => {
    floatingNotifications.forEach((notif, index) => {
      setTimeout(
        () => {
          setFloatingNotifications((prev) => prev.filter((n) => n.id !== notif.id));
        },
        5000 + index * 1000,
      );
    });
  }, [floatingNotifications]);

  const searchUsers = useCallback(
    async (query: string) => {
      if (!query.trim()) {
        setSuggestions([]);
        setMatchingUsers([]);
        return;
      }

      try {
        const res = await apiFetch(
          `${API_BASE}/api/club/users/search?q=${encodeURIComponent(query)}&universityId=${clubData?.university_id || ''}`,
          {},
        );

        if (res.ok) {
          const users = await res.json();
          setSuggestions(users);
          setMatchingUsers(users);
        }
      } catch (error) {
        console.error('User search error:', error);
      }
      // Depend on the field this callback actually reads (university_id), not on
      // clubData.id. They happen to load together today, so the bug was latent,
      // but keying the memo on a value the body never uses is how stale-closure
      // bugs get introduced later.
    },
    [clubData?.university_id],
  );

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      searchUsers(searchQuery);
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [searchQuery, searchUsers]);

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      searchUsers(searchTerm);
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [searchTerm, searchUsers]);

  const handleExportRSVPs = async (eventId?: string) => {
    try {
      const url = eventId
        ? `${API_BASE}/api/clubs/${clubId}/rsvps/download?eventId=${eventId}`
        : `${API_BASE}/api/clubs/${clubId}/rsvps/download/all`;

      const res = await apiFetch(url, {});
      const blob = await res.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = eventId
        ? `${clubData?.name}-event-rsvps.csv`
        : `${clubData?.name}-all-rsvps.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      showSuccessToast('RSVPs exported successfully');
    } catch (error) {
      console.error('Error exporting RSVPs:', error);
      showErrorToast('Failed to export RSVPs');
    }
  };

  const logout = async () => {
    try {
      await apiFetch(`${API_BASE}/auth/logout`, {
        method: 'GET',
      });
      window.location.href = '/';
    } catch (error) {
      console.error('Logout error:', error);
      window.location.href = '/';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US');
  };

  const getTimeSince = (dateString: string) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)}d ago`;
    return `${Math.floor(diffInSeconds / 2592000)}mo ago`;
  };

  const getStats = () => {
    return {
      totalEvents: events.length,
      totalRSVPs: analytics?.total_rsvps || 0,
      totalCertificates: certificates.length,
      totalSubscribers: subscriptions.filter((s) => s.status === 'active').length,
      upcomingEvents: events.filter((e) => new Date(e.event_date) > new Date()).length,
      completedEvents: events.filter((e) => e.status === 'Completed').length,
      avgRating:
        feedback.length > 0
          ? (feedback.reduce((sum, f) => sum + f.rating, 0) / feedback.length).toFixed(1)
          : '0',
    };
  };

  const COLORS = ['#10B981', '#3B82F6', '#EF4444', '#F59E0B', '#8B5CF6', '#EC4899'];
  return {
    clubId,
    loading,
    toasts,
    floatingNotifications,
    setFloatingNotifications,
    clubData,
    committee,
    events,
    certificates,
    feedback,
    subscriptions,
    analytics,
    rsvps,
    isEventModalOpen,
    setIsEventModalOpen,
    isMemberModalOpen,
    setIsMemberModalOpen,
    isCertModalOpen,
    setIsCertModalOpen,
    isNotificationModalOpen,
    setIsNotificationModalOpen,
    selectedEvent,
    setSelectedEvent,
    selectedCommitteeMember,
    setSelectedCommitteeMember,
    isEditingCommitteeMember,
    setIsEditingCommitteeMember,
    searchQuery,
    setSearchQuery,
    searchTerm,
    setSearchTerm,
    suggestions,
    setSuggestions,
    selectedEventId,
    setSelectedEventId,
    matchingUsers,
    setMatchingUsers,
    clubSettings,
    setClubSettings,
    containerVariants,
    itemVariants,
    cardVariants,
    showSuccessToast,
    showErrorToast,
    fetchData,
    handleExportRSVPs,
    logout,
    formatDate,
    getTimeSince,
    getStats,
    COLORS,
  };
}
