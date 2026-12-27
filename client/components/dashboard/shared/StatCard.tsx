'use client';

import { motion, type HTMLMotionProps } from 'framer-motion';

export function StatCard(props: HTMLMotionProps<'div'>) {
  return <motion.div {...props} />;
}
