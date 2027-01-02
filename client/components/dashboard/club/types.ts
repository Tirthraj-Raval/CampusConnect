/** A student returned by the club's student search. */
export type User = {
  id: string;
  name: string;
  email: string;
  profile_pic?: string;
  roll_number?: string | null;
};

/** A committee card (club_members). Decorative: no permissions attached. */
export type ClubMember = {
  id: number | string;
  user_id: string | null;
  name: string;
  role_label: string;
  /** Uploaded card photo, if any. */
  photo_url: string | null;
  /** What pages show: the card photo, else the linked student's photo. */
  photo: string | null;
  display_order: number;
  student_name?: string | null;
  roll_number?: string | null;
};

/** One row of the Registrations tab (form_responses). */
export type RegistrationItem = {
  id: number | string;
  event_id: number;
  status: import('../../../lib/forms').RegistrationStatus;
  answers: Record<string, unknown>;
  rejection_reason: string | null;
  submitted_at: string;
  reviewed_at: string | null;
  has_payment_screenshot: boolean;
  file_fields: string[];
  student_name: string;
  student_email: string;
  roll_number: string | null;
  event_title: string;
  event_date: string;
  fee_amount: string | null;
  registration_type: string;
  fields: import('../../../lib/forms').FormField[];
};

/** One row of the club's Activity tab (audit_log). */
export type ActivityItem = {
  id: number | string;
  created_at: string;
  actor_label: string | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  ip: string | null;
  user_agent: string | null;
};

export type Event = {
  id: string;
  title: string;
  description: string;
  event_date: string;
  time: string;
  location: string;
  poster_url?: string;
  rsvps: number;
  views: number;
  max_capacity: number;
  status: 'Draft' | 'Published' | 'Completed' | 'Cancelled';
  feedback_count: number;
  certificates_generated: number;
  created_at: string;
  custom_html?: string;
  club_id?: string;
  registration_type?: 'one_click' | 'form' | 'form_with_payment' | 'closed';
  registration_form_id?: number | null;
  fee_amount?: string | null;
  payment_qr_url?: string | null;
  payment_instructions?: string | null;
};

export type Certificate = {
  id: string;
  event_id: string;
  user_id: string;
  recipient?: string;
  user_email?: string;
  event_name?: string;
  certificate_url: string;
  generated_at: string;
};

export type Feedback = {
  id: string;
  event_id: string;
  user_id: string;
  user_name?: string;
  event_title?: string;
  rating: number;
  comment?: string;
  submitted_at: string;
};

export type Subscription = {
  id: string;
  user_id: string;
  user_name?: string;
  user_email?: string;
  subscribed_at: string;
  status: 'active' | 'unsubscribed';
};

export type Analytics = {
  total_events: number;
  total_rsvps: number;
  total_certificates: number;
  total_subscribers: number;
  monthly_views: { month: string; views: number }[];
  rsvp_trends: { date: string; count: number }[];
  feedback_pie?: { rating: number; count: number }[];
  subscriber_growth?: { month: string; count: number }[];
};

export type ClubData = {
  id: string;
  name: string;
  university_id: number;
  description: string;
  logo_url?: string;
  about_html?: string;
  created_at: string;
  social_links?: Record<string, string>;
  setup_step?: number;
  setup_completed_at?: string | null;
};

export type RSVP = {
  id: string;
  event_id: string;
  event_date: string;
  user_id: string;
  user_name?: string;
  user_email?: string;
  title?: string;
  max_capacity?: number;
  rsvp_time: string;
  status: 'confirmed' | 'cancelled';
};

export type Toast = {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
};
