'use client';

import { motion, type HTMLMotionProps } from 'framer-motion';

export function Toast(props: HTMLMotionProps<'div'>) {
  return <motion.div {...props} />;
}
