'use client';

import { memo, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { RetainedTabs } from '../shared/RetainedTabs';
import { preloadAfterPaint } from '../shared/preload';
const OverviewTab = memo(dynamic(() => import('./OverviewTab')));
const ProfileTab = memo(dynamic(() => import('./ProfileTab')));
const EventsTab = memo(dynamic(() => import('./EventsTab')));
const ClubsTab = memo(dynamic(() => import('./ClubsTab')));
const RSVPsTab = memo(dynamic(() => import('./RSVPsTab')));
const CertificatesTab = memo(dynamic(() => import('./CertificatesTab')));
const AnalyticsTab = memo(dynamic(() => import('./AnalyticsTab')));
const NotificationsTab = memo(dynamic(() => import('./NotificationsTab')));
const SearchTab = memo(dynamic(() => import('./SearchTab')));
const tabs = {
  dashboard: OverviewTab,
  profile: ProfileTab,
  events: EventsTab,
  clubs: ClubsTab,
  rsvps: RSVPsTab,
  certificates: CertificatesTab,
  analytics: AnalyticsTab,
  notifications: NotificationsTab,
  search: SearchTab,
};
export default function DashboardTabs({ activeSection }: { activeSection: string }) {
  useEffect(
    () =>
      preloadAfterPaint([
        () => import('./OverviewTab'),
        () => import('./ProfileTab'),
        () => import('./EventsTab'),
        () => import('./ClubsTab'),
        () => import('./RSVPsTab'),
        () => import('./CertificatesTab'),
        () => import('./AnalyticsTab'),
        () => import('./NotificationsTab'),
        () => import('./SearchTab'),
      ]),
    [],
  );
  return <RetainedTabs tabs={tabs} activeSection={activeSection} />;
}
