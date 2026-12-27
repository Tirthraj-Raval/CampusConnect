import type { ComponentProps, ReactNode } from 'react';

export function FormField({
  label,
  labelProps,
  children,
  ...props
}: ComponentProps<'div'> & {
  label: ReactNode;
  labelProps?: ComponentProps<'label'>;
}) {
  return (
    <div {...props}>
      <label {...labelProps}>{label}</label>
      {children}
    </div>
  );
}
