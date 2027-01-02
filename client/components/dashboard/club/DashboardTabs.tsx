'use client';

import { memo, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { RetainedTabs } from '../shared/RetainedTabs';
import { preloadAfterPaint } from '../shared/preload';
const OverviewTab = memo(dynamic(() => import('./OverviewTab')));
const CommitteeTab = memo(dynamic(() => import('./CommitteeTab')));
const EventsTab = memo(dynamic(() => import('./EventsTab')));
const RSVPsTab = memo(dynamic(() => import('./RSVPsTab')));
const CertificatesTab = memo(dynamic(() => import('./CertificatesTab')));
const FeedbackTab = memo(dynamic(() => import('./FeedbackTab')));
const SubscriptionsTab = memo(dynamic(() => import('./SubscriptionsTab')));
const AnalyticsTab = memo(dynamic(() => import('./AnalyticsTab')));
const SettingsTab = memo(dynamic(() => import('./SettingsTab')));
const ActivityTab = memo(dynamic(() => import('./ActivityTab')));
const RegistrationsTab = memo(dynamic(() => import('./RegistrationsTab')));
const tabs = {
  dashboard: OverviewTab,
  committee: CommitteeTab,
  events: EventsTab,
  rsvps: RSVPsTab,
  certificates: CertificatesTab,
  feedback: FeedbackTab,
  subscriptions: SubscriptionsTab,
  analytics: AnalyticsTab,
  settings: SettingsTab,
  activity: ActivityTab,
  registrations: RegistrationsTab,
};
export default function DashboardTabs({ activeSection }: { activeSection: string }) {
  useEffect(
    () =>
      preloadAfterPaint([
        () => import('./OverviewTab'),
        () => import('./CommitteeTab'),
        () => import('./EventsTab'),
        () => import('./RSVPsTab'),
        () => import('./CertificatesTab'),
        () => import('./FeedbackTab'),
        () => import('./SubscriptionsTab'),
        () => import('./AnalyticsTab'),
        () => import('./SettingsTab'),
        () => import('./ActivityTab'),
        () => import('./RegistrationsTab'),
      ]),
    [],
  );
  return <RetainedTabs tabs={tabs} activeSection={activeSection} />;
}
