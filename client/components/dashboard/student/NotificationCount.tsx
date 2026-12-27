'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useDashboard } from './context';

export default function NotificationCount() {
  const { floatingNotifications } = useDashboard();

  return (
    <AnimatePresence>
      {floatingNotifications.length > 0 && (
        <motion.div
          initial={{ opacity: 0, x: -100 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -100 }}
          transition={{ duration: 0.6, delay: 2 }}
          className="fixed bottom-6 left-6 bg-gradient-to-r from-purple-500 to-pink-500 text-white px-6 py-3 rounded-2xl shadow-xl flex items-center space-x-3 z-50 max-w-sm"
        >
          <motion.div
            className="w-3 h-3 bg-white rounded-full"
            animate={{ scale: [1, 1.3, 1] }}
            transition={{ duration: 1.5, repeat: Infinity, delay: 0.5 }}
          />
          <span className="text-sm font-bold">5 friends joined!</span>
          <motion.div animate={{ rotate: [0, 360] }} transition={{ duration: 2, repeat: Infinity }}>
            🎉
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
