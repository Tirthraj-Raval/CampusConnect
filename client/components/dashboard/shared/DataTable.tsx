import type { ComponentProps } from 'react';

/** Table semantics shared across rosters, registrations and subscriptions. */
export function DataTable(props: ComponentProps<'table'>) {
  return <table {...props} />;
}
