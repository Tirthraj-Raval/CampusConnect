'use client';

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';

type NavigationState = { activeSection: string; sidebarOpen: boolean };
type NavigationActions = {
  setActiveSection: Dispatch<SetStateAction<string>>;
  setSidebarOpen: Dispatch<SetStateAction<boolean>>;
};
const State = createContext<NavigationState | null>(null);
const Actions = createContext<NavigationActions | null>(null);

export function NavigationProvider({ children }: { children: ReactNode }) {
  const [activeSection, setActiveSection] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const actions = useMemo(() => ({ setActiveSection, setSidebarOpen }), []);
  return (
    <Actions.Provider value={actions}>
      <State.Provider value={{ activeSection, sidebarOpen }}>{children}</State.Provider>
    </Actions.Provider>
  );
}

export function useNavigation() {
  const state = useContext(State);
  if (!state) throw new Error('Dashboard navigation provider is missing');
  return state;
}

export function useNavigationActions() {
  const actions = useContext(Actions);
  if (!actions) throw new Error('Dashboard navigation provider is missing');
  return actions;
}
