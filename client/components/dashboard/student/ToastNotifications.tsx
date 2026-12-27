'use client';

import { Toast } from '../shared/Toast';

import { AnimatePresence } from 'framer-motion';
import { CheckCircle, XCircle } from 'lucide-react';
import { useDashboard } from './context';

export default function ToastNotifications() {
  const { toasts } = useDashboard();

  return (
    <AnimatePresence>
      {toasts.map((toast) => (
        <Toast
          key={toast.id}
          initial={{ opacity: 0, y: 50, scale: 0.8 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 50, scale: 0.8 }}
          className={`fixed bottom-6 right-6 px-6 py-4 rounded-2xl shadow-xl text-white font-semibold z-50 ${
            toast.type === 'success'
              ? 'bg-gradient-to-r from-green-500 to-emerald-500'
              : 'bg-gradient-to-r from-red-500 to-red-600'
          }`}
        >
          <div className="flex items-center space-x-2">
            {toast.type === 'success' ? (
              <CheckCircle className="w-5 h-5" />
            ) : (
              <XCircle className="w-5 h-5" />
            )}
            <span>{toast.message}</span>
          </div>
        </Toast>
      ))}
    </AnimatePresence>
  );
}
