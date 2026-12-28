export type User = {
  id: string;
  name: string;
  email: string;
  profile_pic?: string;
  role?: 'member' | 'editor' | 'secretary';
  joined_at?: string;
  last_active?: string;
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
