'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { useDashboard } from './context';

export default function FloatingNotifications() {
  const { floatingNotifications, setFloatingNotifications } = useDashboard();

  return (
    <AnimatePresence>
      {floatingNotifications.map((notification, index) => (
        <motion.div
          key={notification.id}
          initial={{ opacity: 0, x: 400, scale: 0.8 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: 400, scale: 0.8 }}
          transition={{ duration: 0.4, delay: index * 0.1 }}
          className="fixed top-6 right-6 bg-gradient-to-r from-emerald-500 to-sky-500 text-white px-6 py-4 rounded-2xl shadow-xl flex items-center space-x-3 z-50 max-w-sm"
          style={{ top: `${24 + index * 80}px` }}
        >
          <motion.div
            className="w-3 h-3 bg-white rounded-full"
            animate={{ scale: [1, 1.3, 1] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
          <span className="text-sm font-bold flex-1">{notification.message}</span>
          <motion.div
            animate={{
              y: [0, -3, 0],
              rotate: [0, 10, -10, 0],
            }}
            transition={{ duration: 1, repeat: Infinity }}
          >
            {notification.emoji}
          </motion.div>
          <motion.button
            onClick={() =>
              setFloatingNotifications((prev) => prev.filter((n) => n.id !== notification.id))
            }
            className="w-6 h-6 bg-white/20 hover:bg-white/30 rounded-full flex items-center justify-center transition-colors"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
          >
            <X className="w-3 h-3" />
          </motion.button>
        </motion.div>
      ))}
    </AnimatePresence>
  );
}
