'use client';
import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, ClipboardCheck, Download, ExternalLink, Loader2, Paperclip, RefreshCw, X } from 'lucide-react';
import { useTabActive } from '../shared/RetainedTabs';
import { clubApi } from '../../../lib/api/club';
import { apiFetch, API_BASE } from '../../../lib/api/http';
import { readError } from '../../../lib/api/student';
import { answerText, formatFee, responseFileUrl, STATUS_LABELS, type RegistrationStatus } from '../../../lib/forms';
import { useDashboard } from './context';
import type { RegistrationItem } from './types';

const TABS: { status: RegistrationStatus; label: string }[] = [
  { status: 'pending_payment_verification', label: 'To verify' },
  { status: 'confirmed', label: 'Confirmed' },
  { status: 'rejected', label: 'Not accepted' },
  { status: 'cancelled', label: 'Cancelled' },
];

// The Verification Queue: paid registrations waiting for the club to check the
// payment screenshot, plus every form answer for form-based events.
export default function RegistrationsTab() {
  const { clubId, events, containerVariants, showSuccessToast, showErrorToast, setPendingRegistrations } = useDashboard();
  const active = useTabActive();
  const [status, setStatus] = useState<RegistrationStatus>('pending_payment_verification');
  const [eventId, setEventId] = useState('');
  const [items, setItems] = useState<RegistrationItem[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const formEvents = events.filter((e) => e.registration_type && e.registration_type !== 'one_click');

  const load = useCallback(async () => {
    if (!clubId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await clubApi.registrations(clubId, status, eventId || undefined);
      if (!res.ok) throw new Error();
      const data = await res.json();
      setItems(data.items);
      setCounts(data.counts);
      if (!eventId) setPendingRegistrations(data.counts.pending_payment_verification || 0);
    } catch {
      setError('Could not load registrations. Try again.');
    } finally {
      setLoading(false);
    }
  }, [clubId, status, eventId, setPendingRegistrations]);

  useEffect(() => {
    if (active) load();
  }, [active, load]);

  const exportCsv = async () => {
    if (!eventId) return;
    const res = await apiFetch(`${API_BASE}/api/clubs/${clubId}/events/${eventId}/responses/export`);
    if (!res.ok) return showErrorToast((await readError(res, 'Export failed')).message);
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement('a');
    a.href = url;
    a.download = `responses-event-${eventId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!active) return null;

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Registrations</h2>
          <p className="text-sm text-gray-500">
            Answers to your registration forms. Paid registrations wait here until you check the payment.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={eventId}
            onChange={(e) => setEventId(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
            aria-label="Filter by event"
          >
            <option value="">All events</option>
            {formEvents.map((e) => (
              <option key={e.id} value={e.id}>
                {e.title}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={exportCsv}
            disabled={!eventId}
            title={eventId ? 'Download every answer for this event' : 'Pick an event to export its answers'}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40"
          >
            <Download className="w-4 h-4" /> Export
          </button>
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.status}
            role="tab"
            aria-selected={status === t.status}
            onClick={() => setStatus(t.status)}
            className={`px-4 py-2 rounded-full text-sm font-semibold ${
              status === t.status ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {t.label} {counts[t.status] ? `(${counts[t.status]})` : ''}
          </button>
        ))}
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {!loading && !error && items.length === 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center text-gray-400">
          <ClipboardCheck className="w-8 h-8 mx-auto mb-2" />
          {status === 'pending_payment_verification'
            ? 'Nothing to verify right now.'
            : 'No registrations here yet. Events with a registration form show their answers here.'}
        </div>
      )}
      {loading && items.length === 0 && (
        <div className="flex justify-center p-6">
          <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
        </div>
      )}

      <ul className="space-y-4">
        {items.map((item) => (
          <RegistrationCard
            key={item.id}
            item={item}
            clubId={clubId as string}
            onDone={(message) => {
              showSuccessToast(message);
              load();
            }}
            onError={showErrorToast}
          />
        ))}
      </ul>
    </motion.div>
  );
}

function RegistrationCard({
  item,
  clubId,
  onDone,
  onError,
}: {
  item: RegistrationItem;
  clubId: string;
  onDone: (message: string) => void;
  onError: (message: string) => void;
}) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = item.status === 'pending_payment_verification';
  const screenshot = item.has_payment_screenshot ? responseFileUrl(API_BASE, item.id, 'payment') : null;

  const act = async (kind: 'approve' | 'reject') => {
    setBusy(true);
    const res =
      kind === 'approve'
        ? await clubApi.approveRegistration(clubId, item.id)
        : await clubApi.rejectRegistration(clubId, item.id, reason.trim());
    setBusy(false);
    if (!res.ok) return onError((await readError(res, 'Could not save')).message);
    onDone(kind === 'approve' ? `${item.student_name} is confirmed and was notified` : `${item.student_name} was told why`);
  };

  return (
    <li className="bg-white rounded-2xl shadow border border-gray-100 p-5">
      <div className="flex flex-col lg:flex-row gap-5">
        <div className="flex-1 min-w-0 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-semibold text-gray-900">{item.student_name}</p>
              <p className="text-xs text-gray-500">{[item.roll_number, item.student_email].filter(Boolean).join(' · ')}</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-medium text-gray-800">{item.event_title}</p>
              <p className="text-xs text-gray-500">
                {item.fee_amount ? `${formatFee(item.fee_amount)} · ` : ''}
                {new Date(item.submitted_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
              </p>
            </div>
          </div>

          {item.fields.length > 0 && (
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
              {item.fields.map((f) => (
                <div key={f.id} className="min-w-0">
                  <dt className="text-xs text-gray-500">{f.label}</dt>
                  <dd className="text-gray-800 break-words">
                    {f.type === 'file' ? (
                      item.file_fields.includes(f.id) ? (
                        <a href={responseFileUrl(API_BASE, item.id, f.id)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-emerald-700 hover:underline">
                          <Paperclip className="w-3 h-3" /> Open file
                        </a>
                      ) : (
                        <span className="text-gray-400">No file</span>
                      )
                    ) : (
                      answerText(f, item.answers[f.id]) || <span className="text-gray-400">No answer</span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {item.status === 'rejected' && item.rejection_reason && (
            <p className="text-sm text-red-700 bg-red-50 rounded-lg px-3 py-2">Reason given: {item.rejection_reason}</p>
          )}
          {!pending && (
            <p className="text-xs text-gray-500">
              {STATUS_LABELS[item.status]}
              {item.reviewed_at ? ` · ${new Date(item.reviewed_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}` : ''}
            </p>
          )}
        </div>

        {screenshot && (
          <a href={screenshot} target="_blank" rel="noopener noreferrer" className="block shrink-0 group" title="Open the full screenshot">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={screenshot} alt={`Payment screenshot from ${item.student_name}`} className="w-40 h-56 object-cover rounded-xl border border-gray-200 bg-gray-50" />
            <span className="text-xs text-emerald-700 inline-flex items-center gap-1 mt-1 group-hover:underline">
              <ExternalLink className="w-3 h-3" /> Full size
            </span>
          </a>
        )}
      </div>

      {pending && (
        <div className="mt-4 pt-4 border-t border-gray-100">
          {rejecting ? (
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                autoFocus
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                maxLength={500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Why? The student sees this, e.g. Amount paid was ₹100, not ₹200"
                aria-label="Reason for not accepting"
              />
              <button type="button" disabled={busy || reason.trim().length < 3} onClick={() => act('reject')} className="px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-semibold disabled:opacity-50">
                Send
              </button>
              <button type="button" onClick={() => setRejecting(false)} className="px-4 py-2 rounded-lg bg-gray-100 text-sm font-semibold text-gray-700">
                Back
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <button type="button" disabled={busy} onClick={() => act('approve')} className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50">
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} Payment received
              </button>
              <button type="button" disabled={busy} onClick={() => setRejecting(true)} className="inline-flex items-center gap-1 px-4 py-2 rounded-lg border border-red-200 text-red-700 text-sm font-semibold hover:bg-red-50">
                <X className="w-4 h-4" /> Not accepted
              </button>
            </div>
          )}
        </div>
      )}
    </li>
  );
}
