'use client';

import { useRef, useState } from 'react';
import { Loader2, QrCode } from 'lucide-react';
import { apiFetch } from '../../lib/api/http';
import { readError } from '../../lib/api/student';
import { REGISTRATION_TYPES, type FormField, type RegistrationType } from '../../lib/forms';
import FormBuilder from './FormBuilder';

export type RegistrationDraft = {
  registration_type: RegistrationType;
  fields: FormField[];
  fee_amount: string;
  payment_qr_url: string | null;
  payment_instructions: string;
};

export const emptyRegistration = (): RegistrationDraft => ({
  registration_type: 'one_click',
  fields: [],
  fee_amount: '',
  payment_qr_url: null,
  payment_instructions: '',
});

/** The fields the event create/update request needs. */
export function registrationPayload(draft: RegistrationDraft) {
  const usesForm = draft.registration_type === 'form' || draft.registration_type === 'form_with_payment';
  return {
    registration_type: draft.registration_type,
    ...(usesForm || draft.fields.length ? { registration_form: { fields: draft.fields } } : {}),
    ...(draft.registration_type === 'form_with_payment'
      ? {
          fee_amount: draft.fee_amount,
          payment_qr_url: draft.payment_qr_url,
          payment_instructions: draft.payment_instructions,
        }
      : {}),
  };
}

const input =
  'w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500';

/** "How do students register?" section of the event form. */
export default function RegistrationSettings({
  clubId,
  value,
  onChange,
  responseCount = 0,
  loading = false,
}: {
  clubId: string;
  value: RegistrationDraft;
  onChange: (next: RegistrationDraft) => void;
  responseCount?: number;
  loading?: boolean;
}) {
  const qrInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [qrError, setQrError] = useState<string | null>(null);
  const set = (patch: Partial<RegistrationDraft>) => onChange({ ...value, ...patch });
  const usesForm = value.registration_type === 'form' || value.registration_type === 'form_with_payment';
  const paid = value.registration_type === 'form_with_payment';

  const uploadQr = async (file: File | undefined) => {
    if (qrInput.current) qrInput.current.value = '';
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return setQrError('The QR image must be 2 MB or smaller');
    setUploading(true);
    setQrError(null);
    const form = new FormData();
    form.append('image', file);
    const res = await apiFetch(`/api/club/${clubId}/payment-qr`, { method: 'POST', body: form }).catch(() => null);
    setUploading(false);
    if (!res?.ok) return setQrError(res ? (await readError(res, 'Upload failed')).message : 'Upload failed');
    set({ payment_qr_url: (await res.json()).url });
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" role="radiogroup" aria-label="How students register">
        {REGISTRATION_TYPES.map((t) => (
          <label
            key={t.value}
            className={`cursor-pointer rounded-xl border p-3 ${
              value.registration_type === t.value ? 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500' : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <input
              type="radio"
              name="registration_type"
              className="sr-only"
              checked={value.registration_type === t.value}
              onChange={() => set({ registration_type: t.value })}
            />
            <span className="block text-sm font-semibold text-gray-800">{t.label}</span>
            <span className="block text-xs text-gray-500">{t.hint}</span>
          </label>
        ))}
      </div>

      {paid && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-3">
          <p className="text-sm font-semibold text-gray-800">Fee and payment</p>
          <p className="text-xs text-gray-600">
            Students pay you directly by UPI, then upload a screenshot. Their seat is held while you check it in the
            Registrations tab. No payment gateway is involved.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-4 items-start">
            <div>
              <button
                type="button"
                onClick={() => qrInput.current?.click()}
                className="w-40 h-40 rounded-xl border-2 border-dashed border-gray-300 bg-white flex items-center justify-center overflow-hidden hover:border-emerald-500"
                aria-label={value.payment_qr_url ? 'Change UPI QR code' : 'Upload UPI QR code'}
              >
                {uploading ? (
                  <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
                ) : value.payment_qr_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={value.payment_qr_url} alt="UPI QR code" className="w-full h-full object-contain" />
                ) : (
                  <span className="text-xs text-gray-500 flex flex-col items-center gap-1">
                    <QrCode className="w-8 h-8" /> Upload UPI QR
                  </span>
                )}
              </button>
              <input ref={qrInput} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => uploadQr(e.target.files?.[0])} />
              {qrError && <p className="text-xs text-red-600 mt-1">{qrError}</p>}
            </div>
            <div className="space-y-3">
              <label className="block">
                <span className="block text-xs font-medium text-gray-700 mb-1">Fee (₹)</span>
                <input
                  type="number"
                  min={1}
                  max={100000}
                  step="0.01"
                  inputMode="decimal"
                  className={input}
                  value={value.fee_amount}
                  onChange={(e) => set({ fee_amount: e.target.value })}
                  placeholder="200"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-gray-700 mb-1">Payment instructions (optional)</span>
                <textarea
                  rows={3}
                  maxLength={1000}
                  className={input}
                  value={value.payment_instructions}
                  onChange={(e) => set({ payment_instructions: e.target.value })}
                  placeholder="e.g. Add your roll number in the UPI note. Fees are not refundable."
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {usesForm && (
        <div className="rounded-xl border border-gray-200 p-4">
          <p className="text-sm font-semibold text-gray-800 mb-3">Questions</p>
          {loading ? (
            <p className="text-sm text-gray-400 inline-flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading the form…
            </p>
          ) : (
            <FormBuilder fields={value.fields} onChange={(fields) => set({ fields })} responseCount={responseCount} />
          )}
          {paid && <p className="text-xs text-gray-500 mt-3">The payment screenshot is always asked for; you do not need a question for it.</p>}
        </div>
      )}
    </div>
  );
}
