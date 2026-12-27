'use client';
import { useTabActive } from '../shared/RetainedTabs';

import { DataTable } from '../shared/DataTable';

import { motion } from 'framer-motion';
import { Award, Eye, Download } from 'lucide-react';
import { useDashboard } from './context';

export default function CertificatesTab() {
  const { containerVariants, setIsCertModalOpen, itemVariants, certificates, formatDate } =
    useDashboard();
  const renderCertificates = () => (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-800">Certificate Management</h2>
        <motion.button
          onClick={() => setIsCertModalOpen(true)}
          className="px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <Award className="w-5 h-5 mr-2 inline" />
          Generate Certificates
        </motion.button>
      </div>

      <motion.div
        variants={itemVariants}
        className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden"
      >
        <div className="overflow-x-auto">
          <DataTable className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Event</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">
                  Recipient
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">
                  Issued On
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {certificates.map((cert) => (
                <tr key={cert.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <p className="text-gray-800">{cert.event_name || 'General Certificate'}</p>
                  </td>
                  <td className="px-6 py-4">
                    <div>
                      <p className="font-semibold text-gray-800">
                        {cert.recipient || 'Unknown User'}
                      </p>
                      <p className="text-sm text-gray-600">{cert.user_email}</p>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {formatDate(cert.generated_at)}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex space-x-2">
                      <motion.a
                        href={cert.certificate_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        whileHover={{ scale: 1.1 }}
                      >
                        <Eye className="w-4 h-4" />
                      </motion.a>
                      <motion.a
                        href={cert.certificate_url}
                        download
                        className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                        whileHover={{ scale: 1.1 }}
                      >
                        <Download className="w-4 h-4" />
                      </motion.a>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        </div>
      </motion.div>
    </motion.div>
  );
  const active = useTabActive();
  if (!active) return null;
  return renderCertificates();
}
