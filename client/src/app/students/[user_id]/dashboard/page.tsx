'use client';

import { StudentDashboardProvider } from '../../../../../components/dashboard/student/context';
import DashboardShell from '../../../../../components/dashboard/student/DashboardShell';

export default function StudentDashboardPage() {
  return <StudentDashboardProvider><DashboardShell /></StudentDashboardProvider>;
}
