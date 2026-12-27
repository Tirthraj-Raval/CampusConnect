'use client';

import { createContext, memo, useContext, useState, type ComponentType } from 'react';

const TabActive = createContext(true);

/**
 * Whether the calling tab is the one on screen. A tab returns null while it is
 * hidden (after all of its hooks), so its markup is rebuilt each time it opens:
 * entrance animations replay and charts only lay out while visible, exactly as
 * when each section was rendered by a switch statement.
 */
export function useTabActive() {
  return useContext(TabActive);
}

/** Mount tabs on first use; retain drafts and filters while another tab is open. */
export const RetainedTabs = memo(function RetainedTabs({
  tabs,
  activeSection,
}: {
  tabs: Record<string, ComponentType>;
  activeSection: string;
}) {
  const active = activeSection in tabs ? activeSection : 'dashboard';
  const [visited, setVisited] = useState<string[]>([active]);
  if (!visited.includes(active)) setVisited([...visited, active]);

  return (
    <>
      {visited.map((id) => {
        const Tab = tabs[id];
        return (
          <TabActive.Provider key={id} value={id === active}>
            <Tab />
          </TabActive.Provider>
        );
      })}
    </>
  );
});
