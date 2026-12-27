import { apiFetch } from './http';
import type {
  Analytics,
  Certificate,
  ClubData,
  Event,
  Feedback,
  RSVP,
  Subscription,
  User,
} from '../../components/dashboard/club/types';

/** Keep endpoint shapes explicit while preserving each caller's status handling. */
export const clubApi = {
  details: (id: string) => apiFetch<ClubData>(`/api/club/${id}`),
  committee: (id: string) => apiFetch<User[]>(`/api/clubs/${id}/committee`),
  events: (id: string) => apiFetch<Event[]>(`/api/club/${id}/events`),
  certificates: (id: string) => apiFetch<Certificate[]>(`/api/clubs/${id}/certificates`),
  feedback: (id: string) => apiFetch<Feedback[]>(`/api/clubs/${id}/feedbacks`),
  subscriptions: (id: string) => apiFetch<Subscription[]>(`/api/club/${id}/subscriptions`),
  analytics: (id: string) => apiFetch<Analytics>(`/api/clubs/${id}/dashboard/analytics`),
  rsvps: (id: string) => apiFetch<RSVP[]>(`/api/clubs/${id}/rsvps`),
};
