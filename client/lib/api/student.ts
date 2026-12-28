import { apiFetch } from './http';
import type { Club, Notification } from '../../components/dashboard/student/types';

export type StudentProfile = {
  id: string;
  name: string;
  email: string;
  profile_pic: string | null;
  university_id: number | null;
  university_name?: string | null;
  roll_number: string | null;
  year: number | null;
  program: string | null;
  phone: string | null;
  onboarding_completed_at: string | null;
  onboarding_required: boolean;
  missing_fields: string[];
};

/** Fields the student can edit; send only the ones that changed. */
export type StudentProfileUpdate = Partial<
  Pick<StudentProfile, 'name' | 'roll_number' | 'program' | 'phone' | 'profile_pic'>
> & { year?: number | string | null };

const json = (body: unknown): RequestInit => ({
  method: 'PUT',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export const studentApi = {
  profile: () => apiFetch<StudentProfile>('/api/student/me'),
  updateProfile: (body: StudentProfileUpdate) => apiFetch<StudentProfile>('/api/student/me', json(body)),
  uploadPhoto: (file: File) => {
    const form = new FormData();
    form.append('image', file);
    return apiFetch<StudentProfile>('/api/student/me/photo', { method: 'POST', body: form });
  },
  completeOnboarding: () => apiFetch<StudentProfile>('/api/student/onboarding/complete', { method: 'POST' }),
  programs: () => apiFetch<string[]>('/api/student/programs'),
  subscriptions: () => apiFetch<Club[]>('/api/student/subscriptions'),
  notifications: () => apiFetch<Notification[]>('/api/student/notifications'),
};

/** Server validation errors look like { error, field? }. */
export async function readError(res: Response, fallback: string) {
  try {
    const data = await res.json();
    return { message: (data?.error as string) || fallback, field: data?.field as string | undefined };
  } catch {
    return { message: fallback, field: undefined };
  }
}
