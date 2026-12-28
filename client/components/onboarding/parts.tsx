'use client';

import { useRef, useState, type ReactNode } from 'react';
import { Camera, Check, Loader2, AlertCircle } from 'lucide-react';
import type { SaveStatus } from './useAutosave';

/** Full-page frame matching the login pages (white card on the emerald/sky gradient). */
export function OnboardingFrame({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-sky-50 to-emerald-100 flex items-center justify-center px-4 py-10">
      <div className={`bg-white shadow-xl rounded-3xl w-full ${wide ? 'max-w-4xl' : 'max-w-2xl'} p-6 sm:p-10`}>
        <div className="text-2xl font-extrabold text-gray-800 mb-6">
          Campus<span className="text-emerald-600">Connect</span>
        </div>
        {children}
      </div>
    </div>
  );
}

export function SaveIndicator({ status }: { status: SaveStatus }) {
  if (status === 'idle') return <span className="text-xs text-gray-400">Changes save automatically</span>;
  if (status === 'saving')
    return (
      <span className="text-xs text-gray-500 inline-flex items-center gap-1">
        <Loader2 className="w-3 h-3 animate-spin" /> Saving...
      </span>
    );
  if (status === 'saved')
    return (
      <span className="text-xs text-emerald-600 inline-flex items-center gap-1">
        <Check className="w-3 h-3" /> Saved
      </span>
    );
  return (
    <span className="text-xs text-red-600 inline-flex items-center gap-1">
      <AlertCircle className="w-3 h-3" /> Not saved yet
    </span>
  );
}

export function Field({
  label,
  required,
  error,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="block text-sm font-semibold text-gray-700 mb-2">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </span>
      {children}
      {error ? (
        <span className="block text-xs text-red-600 mt-1">{error}</span>
      ) : hint ? (
        <span className="block text-xs text-gray-400 mt-1">{hint}</span>
      ) : null}
    </label>
  );
}

export const inputClass = (error?: string) =>
  `w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-300 ${
    error ? 'border-red-400' : 'border-gray-300'
  }`;

/** Round image picker; uploads immediately and shows the server's URL. */
export function ImagePicker({
  src,
  alt,
  onUpload,
  rounded = 'rounded-full',
}: {
  src: string | null | undefined;
  alt: string;
  onUpload: (file: File) => Promise<string | null>;
  rounded?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return setError('Image must be 2 MB or smaller');
    setBusy(true);
    setError(await onUpload(file));
    setBusy(false);
    if (input.current) input.current.value = '';
  };

  return (
    <div className="flex items-center gap-5">
      <button
        type="button"
        onClick={() => input.current?.click()}
        className={`relative w-24 h-24 ${rounded} overflow-hidden border-4 border-emerald-100 shadow-lg bg-gray-50 flex items-center justify-center group`}
        aria-label={`Upload ${alt}`}
      >
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={alt} className="w-full h-full object-cover" />
        ) : (
          <Camera className="w-8 h-8 text-gray-400" />
        )}
        <span className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
          {busy ? <Loader2 className="w-6 h-6 text-white animate-spin" /> : <Camera className="w-6 h-6 text-white" />}
        </span>
      </button>
      <div className="text-sm">
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="text-emerald-600 font-semibold hover:underline"
          disabled={busy}
        >
          {src ? 'Change' : 'Upload'} {alt}
        </button>
        <p className="text-xs text-gray-400 mt-1">JPG, PNG or WebP, up to 2 MB</p>
        {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => pick(e.target.files?.[0])}
      />
    </div>
  );
}

export function PrimaryButton({
  children,
  busy,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { busy?: boolean }) {
  return (
    <button
      {...props}
      disabled={busy || props.disabled}
      className={`inline-flex items-center justify-center gap-2 px-6 py-3 bg-emerald-600 text-white font-semibold rounded-full shadow hover:bg-emerald-700 transition disabled:opacity-60 ${props.className || ''}`}
    >
      {busy && <Loader2 className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  );
}

export function SecondaryButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`px-6 py-3 rounded-full font-semibold text-gray-600 border border-gray-300 hover:bg-gray-50 transition disabled:opacity-60 ${props.className || ''}`}
    />
  );
}
