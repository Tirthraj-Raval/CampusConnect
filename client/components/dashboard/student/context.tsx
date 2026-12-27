'use client';
import { NavigationProvider } from '../shared/Navigation';

import { createContext, useContext, type ReactNode } from 'react';
import { useStudentDashboard } from './useStudentDashboard';
type DashboardState = ReturnType<typeof useStudentDashboard>;
const Context = createContext<DashboardState | null>(null);
export function StudentDashboardProvider({ children }: { children: ReactNode }) {
  const state = useStudentDashboard();
  return (
    <NavigationProvider>
      <Context.Provider value={state}>{children}</Context.Provider>
    </NavigationProvider>
  );
}
export function useDashboard() {
  const state = useContext(Context);
  if (!state) throw new Error('Dashboard provider is missing');
  return state;
}
