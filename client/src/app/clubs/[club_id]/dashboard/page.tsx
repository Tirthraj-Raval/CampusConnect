'use client';

import { ClubDashboardProvider } from '../../../../../components/dashboard/club/context';
import DashboardShell from '../../../../../components/dashboard/club/DashboardShell';

export default function ClubDashboardPage() {
  return <ClubDashboardProvider><DashboardShell /></ClubDashboardProvider>;
}
