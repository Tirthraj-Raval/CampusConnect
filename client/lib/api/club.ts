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
  /** Setup wizard autosave; send only the fields that changed. */
  saveSetup: (id: string, body: ClubSetupUpdate) =>
    apiFetch<ClubData>(`/api/club/${id}/setup`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  publish: (id: string) => apiFetch<ClubData>(`/api/club/${id}/setup/publish`, { method: 'POST' }),
  uploadLogo: (id: string, file: File) => {
    const form = new FormData();
    form.append('image', file);
    return apiFetch<ClubData>(`/api/club/${id}/logo`, { method: 'POST', body: form });
  },
  searchStudents: (q: string) => apiFetch<User[]>(`/api/club/users/search?q=${encodeURIComponent(q)}`),
  addMember: (id: string, userId: string, role: string) =>
    apiFetch(`/api/clubs/${id}/committee`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, role }),
    }),
  removeMember: (id: string, userId: string) =>
    apiFetch(`/api/clubs/${id}/committee/${userId}`, { method: 'DELETE' }),
};

export type ClubSetupUpdate = Partial<
  Pick<ClubData, 'description' | 'logo_url' | 'about_html' | 'social_links' | 'setup_step'>
>;

export const CLUB_SETUP_STEPS = 5;
