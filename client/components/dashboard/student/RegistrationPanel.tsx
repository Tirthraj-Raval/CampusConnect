'use client';

import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Clock, Loader2, Lock } from 'lucide-react';
import { apiFetch, API_BASE } from '../../../lib/api/http';
import { confirmAction } from '../shared/ConfirmDialog';
import {
  formatFee,
  MAX_UPLOAD_BYTES,
  responseFileUrl,
  type MyRegistration,
  type RegistrationInfo,
} from '../../../lib/forms';
import FormRenderer from '../../forms/FormRenderer';
import { useDashboard } from './context';

/**
 * Register / cancel area of the event popup. One-click events keep the plain
 * RSVP button; form events show the club's questions; paid events add the fee,
 * the UPI QR and a payment screenshot upload, then show the review status.
 */
export default function RegistrationPanel({ eventId }: { eventId: string }) {
  const { student, isEventRSVPed, rsvpEvent, cancelRsvp, fetchRsvps, showSuccessToast } = useDashboard();
  const [info, setInfo] = useState<RegistrationInfo | null>(null);
  const [mine, setMine] = useState<MyRegistration | null>(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [files, setFiles] = useState<Record<string, File | null>>({});
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch(`${API_BASE}/api/club/events/${eventId}/registration-form`);
      const data: RegistrationInfo | null = res.ok ? await res.json() : null;
      setInfo(data);
      if (data && (data.registration_type === 'form' || data.registration_type === 'form_with_payment')) {
        const r = await apiFetch(`${API_BASE}/api/student/registrations/${eventId}`);
        const reg: MyRegistration | null = r.ok ? await r.json() : null;
        setMine(reg);
        // Submitting again starts from the earlier answers.
        if (reg && (reg.status === 'rejected' || reg.status === 'cancelled')) setValues(reg.answers || {});
      } else {
        setMine(null);
      }
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    setOpen(false);
    setValues({});
    setFiles({});
    setScreenshot(null);
    setErrors({});
    load();
  }, [load]);

  const cancel = async () => {
    if (!confirmAction('Cancel your registration for this event?')) return;
    await cancelRsvp(Number(eventId));
    await load();
  };

  const submit = async () => {
    if (!info) return;
    setBusy(true);
    setErrors({});
    const form = new FormData();
    form.append('answers', JSON.stringify(values));
    for (const [id, file] of Object.entries(files)) if (file) form.append(`file_${id}`, file);
    if (screenshot) form.append('payment_screenshot', screenshot);
    try {
      const res = await apiFetch(`${API_BASE}/api/student/registrations/${eventId}`, { method: 'POST', body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const field = String(data.field || '');
        if (field.startsWith('answers.')) setErrors({ [field.slice(8)]: data.error });
        else if (field === 'payment_screenshot') setErrors({ _payment: data.error });
        else setErrors({ _form: data.error || 'Could not register' });
        return;
      }
      showSuccessToast(data.status === 'confirmed' ? "You're registered!" : 'Submitted. The club will verify your payment.');
      setOpen(false);
      await Promise.all([load(), fetchRsvps()]);
    } catch {
      setErrors({ _form: 'Could not reach the server. Check your connection.' });
    } finally {
      setBusy(false);
    }
  };

  const button =
    'w-full px-6 py-3 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50';

  if (loading && !info) {
    return (
      <div className="flex justify-center py-4">
        <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
      </div>
    );
  }

  const type = info?.registration_type || 'one_click';
  const registered = isEventRSVPed(eventId);

  if (type === 'one_click' || type === 'closed') {
    if (registered) {
      return (
        <motion.button onClick={() => cancelRsvp(Number(eventId))} className={`${button} bg-gradient-to-r from-red-500 to-red-600 text-white`} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
          Cancel RSVP
        </motion.button>
      );
    }
    if (type === 'closed') {
      return (
        <div className="w-full px-6 py-3 rounded-xl bg-gray-100 text-gray-600 font-semibold text-center inline-flex items-center justify-center gap-2">
          <Lock className="w-4 h-4" /> Registration closed
        </div>
      );
    }
    return (
      <motion.button onClick={() => rsvpEvent(eventId)} className={`${button} bg-gradient-to-r from-emerald-500 to-sky-500 text-white`} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
        RSVP to Event
      </motion.button>
    );
  }

  const paid = type === 'form_with_payment';

  if (mine?.status === 'confirmed' || mine?.status === 'pending_payment_verification') {
    const confirmed = mine.status === 'confirmed';
    return (
      <div className="space-y-3">
        <div className={`rounded-xl p-4 border ${confirmed ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'}`}>
          <p className={`font-semibold inline-flex items-center gap-2 ${confirmed ? 'text-emerald-800' : 'text-amber-800'}`}>
            {confirmed ? <CheckCircle2 className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
            {confirmed ? "You're registered" : 'Payment under review'}
          </p>
          <p className="text-sm text-gray-600 mt-1">
            {confirmed
              ? paid
                ? 'The club verified your payment.'
                : 'Your answers were sent to the club.'
              : 'Your seat is held. The club will check your payment and you will get a notification.'}
          </p>
          {mine.has_payment_screenshot && (
            <a href={responseFileUrl(API_BASE, mine.id, 'payment')} target="_blank" rel="noopener noreferrer" className="text-xs text-emerald-700 hover:underline">
              View the screenshot you sent
            </a>
          )}
        </div>
        <button type="button" onClick={cancel} className="w-full text-sm text-red-600 hover:underline">
          Cancel registration
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {mine?.status === 'rejected' && (
        <div className="rounded-xl p-4 border bg-red-50 border-red-200">
          <p className="font-semibold text-red-800 inline-flex items-center gap-2">
            <AlertCircle className="w-5 h-5" /> Not accepted
          </p>
          <p className="text-sm text-gray-700 mt-1">{mine.rejection_reason}</p>
          <p className="text-xs text-gray-500 mt-1">You can fix it and submit again.</p>
        </div>
      )}

      {!open ? (
        <motion.button onClick={() => setOpen(true)} className={`${button} bg-gradient-to-r from-emerald-500 to-sky-500 text-white`} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
          {mine?.status === 'rejected' ? 'Submit again' : paid ? `Register · ${formatFee(info?.fee_amount)}` : 'Register'}
        </motion.button>
      ) : (
        <div className="rounded-2xl border border-gray-200 p-4 space-y-4 bg-white">
          {(info?.fields.length || 0) > 0 && (
            <FormRenderer
              fields={info!.fields}
              values={values}
              files={files}
              errors={errors}
              rollNumber={student?.roll_number}
              keptFiles={mine?.file_fields || []}
              onValue={(id, v) => setValues((prev) => ({ ...prev, [id]: v }))}
              onFile={(id, file, error) => {
                setFiles((prev) => ({ ...prev, [id]: file }));
                setErrors((prev) => ({ ...prev, [id]: error || '' }));
              }}
            />
          )}

          {paid && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-3">
              <p className="font-semibold text-gray-800">Pay {formatFee(info?.fee_amount)} by UPI</p>
              {info?.payment_qr_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={info.payment_qr_url} alt="UPI QR code to pay the club" className="w-48 h-48 object-contain bg-white rounded-lg border mx-auto" />
              )}
              {info?.payment_instructions && <p className="text-sm text-gray-700 whitespace-pre-line">{info.payment_instructions}</p>}
              <label className="block">
                <span className="block text-sm font-medium text-gray-800 mb-1">
                  Screenshot of your payment <span className="text-red-500">*</span>
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="block text-sm text-gray-600 file:mr-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-emerald-50 file:text-emerald-700"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    if (file && file.size > MAX_UPLOAD_BYTES) {
                      e.target.value = '';
                      setScreenshot(null);
                      return setErrors((prev) => ({ ...prev, _payment: 'Screenshot must be 5 MB or smaller' }));
                    }
                    setScreenshot(file);
                    setErrors((prev) => ({ ...prev, _payment: '' }));
                  }}
                />
              </label>
              {errors._payment && <p className="text-xs text-red-600">{errors._payment}</p>}
            </div>
          )}

          {errors._form && <p className="text-sm text-red-600">{errors._form}</p>}
          <div className="flex gap-3">
            <button type="button" onClick={() => setOpen(false)} className="flex-1 px-4 py-2 rounded-lg bg-gray-100 text-gray-700 font-semibold hover:bg-gray-200">
              Not now
            </button>
            <button
              type="button"
              onClick={submit}
              disabled={busy || (paid && !screenshot)}
              className="flex-1 px-4 py-2 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 disabled:opacity-50 inline-flex items-center justify-center gap-2"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              {paid ? 'Submit for verification' : 'Submit registration'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
