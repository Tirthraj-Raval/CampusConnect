import { apiFetch } from './http';
import type {
  ActivityItem,
  Analytics,
  Certificate,
  ClubData,
  ClubMember,
  RegistrationItem,
  Event,
  Feedback,
  RSVP,
  Subscription,
  User,
} from '../../components/dashboard/club/types';

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

/** Keep endpoint shapes explicit while preserving each caller's status handling. */
export const clubApi = {
  details: (id: string) => apiFetch<ClubData>(`/api/club/${id}`),
  members: (id: string) => apiFetch<ClubMember[]>(`/api/clubs/${id}/members`),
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
  /** Add a committee card: a linked student (user_id) or just a name. Returns { member, members }. */
  addMember: (id: string, body: { role_label: string; name?: string; user_id?: string }) =>
    apiFetch<{ member: ClubMember; members: ClubMember[] }>(`/api/clubs/${id}/members`, json('POST', body)),
  updateMember: (id: string, memberId: ClubMember['id'], body: { name?: string; role_label?: string }) =>
    apiFetch<ClubMember[]>(`/api/clubs/${id}/members/${memberId}`, json('PUT', body)),
  reorderMembers: (id: string, ids: ClubMember['id'][]) =>
    apiFetch<ClubMember[]>(`/api/clubs/${id}/members/order`, json('PUT', { ids: ids.map(String) })),
  uploadMemberPhoto: (id: string, memberId: ClubMember['id'], file: File) => {
    const form = new FormData();
    form.append('image', file);
    return apiFetch<ClubMember[]>(`/api/clubs/${id}/members/${memberId}/photo`, { method: 'POST', body: form });
  },
  removeMemberPhoto: (id: string, memberId: ClubMember['id']) =>
    apiFetch<ClubMember[]>(`/api/clubs/${id}/members/${memberId}/photo`, { method: 'DELETE' }),
  removeMember: (id: string, memberId: ClubMember['id']) =>
    apiFetch<ClubMember[]>(`/api/clubs/${id}/members/${memberId}`, { method: 'DELETE' }),
  registrations: (id: string, status: string, eventId?: string) =>
    apiFetch<{ items: RegistrationItem[]; counts: Record<string, number> }>(
      `/api/clubs/${id}/registrations?status=${encodeURIComponent(status)}${eventId ? `&eventId=${encodeURIComponent(eventId)}` : ''}`,
    ),
  approveRegistration: (id: string, responseId: RegistrationItem['id']) =>
    apiFetch(`/api/clubs/${id}/registrations/${responseId}/approve`, { method: 'POST' }),
  rejectRegistration: (id: string, responseId: RegistrationItem['id'], reason: string) =>
    apiFetch(`/api/clubs/${id}/registrations/${responseId}/reject`, json('POST', { reason })),
  activity: (id: string, before?: ActivityItem['id']) =>
    apiFetch<{ items: ActivityItem[]; has_more: boolean }>(
      `/api/clubs/${id}/activity${before ? `?before=${encodeURIComponent(String(before))}` : ''}`,
    ),
};

export type ClubSetupUpdate = Partial<
  Pick<ClubData, 'description' | 'logo_url' | 'about_html' | 'social_links' | 'setup_step'>
>;

export const CLUB_SETUP_STEPS = 5;
