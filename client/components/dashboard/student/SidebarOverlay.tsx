'use client';
import { useNavigation, useNavigationActions } from '../shared/Navigation';

import { motion, AnimatePresence } from 'framer-motion';


export default function SidebarOverlay() {
  const { sidebarOpen } = useNavigation();
  const { setSidebarOpen } = useNavigationActions();

  return (
    <AnimatePresence>
      {sidebarOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/20 backdrop-blur-sm z-30 lg:hidden"
        />
      )}
    </AnimatePresence>
  );
}
