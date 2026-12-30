export type EventCapacity = {
  eventId: number;
  title: string;
  event_date: string;
  maxCapacity: number;
  currentCount: number;
};

export type Notification = {
  id: number;
  event_id: number;
  club_id: string;
  event_title: string;
  message: string;
  notify_at: string;
  sent: boolean;
  read_at: string | null;
};

export type ClubSearchResult = {
  id: string;
  name: string;
  logo_url: string;
  description: string;
};

export type StudentSearchResult = {
  id: string;
  name: string;
  email: string;
};

export type EventSearchResult = {
  id: string;
  title: string;
  description: string;
  event_date: string;
  location: string;
  club_name: string;
};

export type Club = {
  id: string;
  name: string;
  description: string;
  logo_url: string;
  about_html?: string;
};

export type Event = {
  id: string;
  club_id?: string;
  title: string;
  description: string;
  date: string;
  status: string;
  location?: string;
  event_date?: string;
  club_name?: string;
  max_capacity?: number;
  custom_html?: string;
};

export type EventDetails = Event & {
  location: string;
  created_by: string;
  capacity: number;
  custom_html: string;
};
