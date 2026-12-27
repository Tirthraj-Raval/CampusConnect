'use client';
import { useTabActive } from '../shared/RetainedTabs';

import { EmptyState } from '../shared/EmptyState';

import { motion } from 'framer-motion';
import { Award, Download } from 'lucide-react';
import { useDashboard } from './context';

export default function CertificatesTab() {
  const { containerVariants, itemVariants, certificates, cardVariants } = useDashboard();
  const renderCertificates = () => (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-8"
    >
      <motion.div
        variants={itemVariants}
        className="bg-white rounded-3xl p-8 shadow-2xl border border-gray-100"
      >
        <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center">
          <Award className="w-8 h-8 text-yellow-500 mr-3" />
          My Certificates
        </h2>

        {certificates.length === 0 ? (
          <EmptyState className="text-center py-12">
            <Award className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">No certificates earned yet</p>
            <p className="text-gray-400 text-sm mt-2">Complete events to earn certificates!</p>
          </EmptyState>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {certificates.map((cert, index) => (
              <motion.div
                // Keyed on the certificate's own id, not event_id: a student can
                // hold more than one certificate for the same event, and
                // event_id is now nullable (it is set to NULL when an event is
                // deleted so the certificate survives). Either case produced
                // duplicate or null React keys.
                key={cert.id}
                variants={cardVariants}
                whileHover="hover"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                className="bg-gradient-to-br from-yellow-50 to-orange-50 rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 border border-yellow-200"
              >
                <div className="flex items-start justify-between mb-4">
                  <motion.div
                    className="w-16 h-16 bg-gradient-to-r from-yellow-500 to-orange-500 rounded-xl flex items-center justify-center text-white text-3xl shadow-lg"
                    whileHover={{ rotate: [0, -10, 10, 0] }}
                    transition={{ duration: 0.5 }}
                  >
                    🏆
                  </motion.div>
                  <span className="text-xs text-yellow-600 font-bold bg-yellow-100 px-3 py-1 rounded-full">
                    Certificate
                  </span>
                </div>

                <h3 className="font-bold text-gray-800 mb-2 text-lg">{cert.event_title}</h3>
                <p className="text-sm text-gray-600 mb-4">Club Name: {cert.club_name}</p>
                <p className="text-sm text-gray-500 mb-4">
                  Issued on: {new Date(cert.generated_at).toLocaleDateString()}
                </p>
                <p className="text-sm text-gray-500 mb-4">University: {cert.university_name}</p>

                <motion.a
                  href={cert.certificate_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center w-full bg-gradient-to-r from-yellow-500 to-orange-500 text-white px-4 py-3 rounded-xl font-bold shadow-md hover:shadow-lg transition-all duration-300"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Download className="w-5 h-5 mr-2" />
                  Download Certificate
                </motion.a>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </motion.div>
  );
  const active = useTabActive();
  if (!active) return null;
  return renderCertificates();
}
