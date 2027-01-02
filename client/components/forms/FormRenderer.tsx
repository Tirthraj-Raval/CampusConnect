'use client';

import { Paperclip } from 'lucide-react';
import { MAX_UPLOAD_BYTES, type FormField } from '../../lib/forms';

const input =
  'w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 disabled:bg-gray-50';

/** Renders a form's questions for a student to answer. */
export default function FormRenderer({
  fields,
  values,
  files,
  onValue,
  onFile,
  rollNumber,
  errors = {},
  keptFiles = [],
  disabled = false,
}: {
  fields: FormField[];
  values: Record<string, unknown>;
  files: Record<string, File | null>;
  onValue: (id: string, value: unknown) => void;
  onFile: (id: string, file: File | null, error?: string) => void;
  rollNumber?: string | null;
  errors?: Record<string, string>;
  keptFiles?: string[];
  disabled?: boolean;
}) {
  if (!fields.length) return <p className="text-sm text-gray-400">No questions yet.</p>;

  return (
    <div className="space-y-4">
      {fields.map((field) => {
        const error = errors[field.id];
        const border = error ? 'border-red-400' : 'border-gray-300';
        const id = `q-${field.id}`;
        const value = values[field.id];
        const title = (
          <label htmlFor={id} className="block text-sm font-medium text-gray-800 mb-1">
            {field.label || <span className="text-gray-400">Untitled question</span>}
            {field.required && <span className="text-red-500"> *</span>}
          </label>
        );
        const help = field.help ? <p className="text-xs text-gray-500 mb-1">{field.help}</p> : null;
        const errorLine = error ? <p className="text-xs text-red-600 mt-1">{error}</p> : null;

        if (field.type === 'checkbox') {
          return (
            <div key={field.id}>
              <label className="inline-flex items-start gap-2 text-sm text-gray-800">
                <input
                  id={id}
                  type="checkbox"
                  className="mt-0.5"
                  disabled={disabled}
                  checked={value === true}
                  onChange={(e) => onValue(field.id, e.target.checked)}
                />
                <span>
                  {field.label || 'Untitled question'}
                  {field.required && <span className="text-red-500"> *</span>}
                </span>
              </label>
              {field.help && <p className="text-xs text-gray-500 ml-6">{field.help}</p>}
              {errorLine}
            </div>
          );
        }

        let control: React.ReactNode;
        switch (field.type) {
          case 'long_text':
            control = (
              <textarea id={id} rows={4} maxLength={5000} disabled={disabled} className={`${input} ${border}`} value={String(value ?? '')} onChange={(e) => onValue(field.id, e.target.value)} />
            );
            break;
          case 'select':
            control = (
              <select id={id} disabled={disabled} className={`${input} ${border}`} value={String(value ?? '')} onChange={(e) => onValue(field.id, e.target.value)}>
                <option value="">Choose…</option>
                {(field.options || []).filter(Boolean).map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            );
            break;
          case 'multi_select': {
            const selected = Array.isArray(value) ? (value as string[]) : [];
            control = (
              <div id={id} className="flex flex-wrap gap-x-4 gap-y-1">
                {(field.options || []).filter(Boolean).map((o) => (
                  <label key={o} className="inline-flex items-center gap-1.5 text-sm text-gray-700">
                    <input
                      type="checkbox"
                      disabled={disabled}
                      checked={selected.includes(o)}
                      onChange={(e) => onValue(field.id, e.target.checked ? [...selected, o] : selected.filter((s) => s !== o))}
                    />
                    {o}
                  </label>
                ))}
              </div>
            );
            break;
          }
          case 'roll_number':
            control = <input id={id} className={`${input} ${border}`} value={rollNumber || 'Add your roll number in Profile first'} disabled readOnly />;
            break;
          case 'file': {
            const chosen = files[field.id];
            control = (
              <div>
                <input
                  id={id}
                  type="file"
                  disabled={disabled}
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  className="block text-sm text-gray-600 file:mr-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-emerald-50 file:text-emerald-700"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    if (file && file.size > MAX_UPLOAD_BYTES) {
                      e.target.value = '';
                      return onFile(field.id, null, 'File must be 5 MB or smaller');
                    }
                    onFile(field.id, file);
                  }}
                />
                {!chosen && keptFiles.includes(field.id) && (
                  <p className="text-xs text-gray-500 mt-1 inline-flex items-center gap-1">
                    <Paperclip className="w-3 h-3" /> Your earlier file is kept unless you choose a new one.
                  </p>
                )}
              </div>
            );
            break;
          }
          default: {
            const type = field.type === 'email' ? 'email' : field.type === 'phone' ? 'tel' : field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text';
            control = (
              <input
                id={id}
                type={type}
                maxLength={field.type === 'text' ? 500 : undefined}
                disabled={disabled}
                className={`${input} ${border}`}
                value={String(value ?? '')}
                onChange={(e) => onValue(field.id, e.target.value)}
              />
            );
          }
        }

        return (
          <div key={field.id}>
            {title}
            {help}
            {control}
            {errorLine}
          </div>
        );
      })}
    </div>
  );
}
