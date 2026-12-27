import { apiFetch } from './http';
import type { Club, Notification } from '../../components/dashboard/student/types';

export type StudentProfile = {
  id: string;
  name: string;
  email: string;
  profile_pic: string | null;
  university_id: number | null;
};

export const studentApi = {
  profile: () => apiFetch<StudentProfile>('/api/student/me'),
  subscriptions: () => apiFetch<Club[]>('/api/student/subscriptions'),
  notifications: () => apiFetch<Notification[]>('/api/student/notifications'),
};
