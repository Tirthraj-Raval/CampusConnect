'use client';

import { motion, type HTMLMotionProps } from 'framer-motion';
import type { ReactNode } from 'react';

/** Shared backdrop/panel structure; callers retain their existing motion and dismissal behavior. */
export function Modal({
  backdrop,
  panel,
  children,
}: {
  backdrop: HTMLMotionProps<'div'>;
  panel: HTMLMotionProps<'div'>;
  children: ReactNode;
}) {
  return (
    <motion.div {...backdrop}>
      <motion.div {...panel}>{children}</motion.div>
    </motion.div>
  );
}
