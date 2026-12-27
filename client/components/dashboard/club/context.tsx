'use client';
import { NavigationProvider } from '../shared/Navigation';

import { createContext, useContext, type ReactNode } from 'react';
import { useClubDashboard } from './useClubDashboard';
type DashboardState = ReturnType<typeof useClubDashboard>;
const Context = createContext<DashboardState | null>(null);
export function ClubDashboardProvider({ children }: { children: ReactNode }) {
  const state = useClubDashboard();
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
