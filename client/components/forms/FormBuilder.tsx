'use client';

import { useState } from 'react';
import { ArrowDown, ArrowUp, Copy, Eye, GripVertical, Pencil, Plus, Trash2 } from 'lucide-react';
import { FIELD_TYPES, MAX_FIELDS, newField, type FieldType, type FormField } from '../../lib/forms';
import FormRenderer from './FormRenderer';

const input =
  'w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500';

/**
 * Question editor for a registration form. Questions can be reordered by
 * dragging the handle or with the arrows (keyboard friendly). Changes are
 * kept in the parent and saved together with the event.
 */
export default function FormBuilder({
  fields,
  onChange,
  responseCount = 0,
}: {
  fields: FormField[];
  onChange: (fields: FormField[]) => void;
  responseCount?: number;
}) {
  const [preview, setPreview] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const full = fields.length >= MAX_FIELDS;
  const hasRoll = fields.some((f) => f.type === 'roll_number');

  const update = (index: number, patch: Partial<FormField>) =>
    onChange(fields.map((f, i) => (i === index ? { ...f, ...patch } : f)));

  const move = (from: number, to: number) => {
    if (to < 0 || to >= fields.length || from === to) return;
    const next = [...fields];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next);
  };

  const add = (type: FieldType) => {
    if (full) return;
    onChange([...fields, newField(type)]);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-gray-600">
          {fields.length} question{fields.length === 1 ? '' : 's'}
          {responseCount > 0 && (
            <span className="text-amber-700">
              {' '}
              · {responseCount} {responseCount === 1 ? 'person has' : 'people have'} already answered. Removing a
              question hides their answer to it.
            </span>
          )}
        </p>
        <button
          type="button"
          onClick={() => setPreview((p) => !p)}
          className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:underline"
        >
          {preview ? <Pencil className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          {preview ? 'Back to editing' : 'Preview as a student'}
        </button>
      </div>

      {preview ? (
        <div className="border border-dashed border-gray-300 rounded-xl p-4 bg-white">
          <FormRenderer fields={fields} values={{}} files={{}} onValue={() => {}} onFile={() => {}} rollNumber="TS2240001" disabled />
        </div>
      ) : (
        <ol className="space-y-3">
          {fields.map((field, index) => {
            const typeInfo = FIELD_TYPES.find((t) => t.type === field.type);
            const hasOptions = field.type === 'select' || field.type === 'multi_select';
            return (
              <li
                key={field.id}
                onDragOver={(e) => {
                  if (dragIndex === null) return;
                  e.preventDefault();
                  setOverIndex(index);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragIndex !== null) move(dragIndex, index);
                  setDragIndex(null);
                  setOverIndex(null);
                }}
                className={`bg-white border rounded-xl p-3 space-y-2 ${
                  overIndex === index && dragIndex !== null && dragIndex !== index ? 'border-emerald-500 ring-2 ring-emerald-200' : 'border-gray-200'
                } ${dragIndex === index ? 'opacity-50' : ''}`}
              >
                <div className="flex items-start gap-2">
                  <span
                    draggable
                    onDragStart={(e) => {
                      setDragIndex(index);
                      e.dataTransfer.effectAllowed = 'move';
                    }}
                    onDragEnd={() => {
                      setDragIndex(null);
                      setOverIndex(null);
                    }}
                    className="mt-2 cursor-grab text-gray-400 hover:text-gray-600"
                    title="Drag to reorder"
                    aria-hidden
                  >
                    <GripVertical className="w-4 h-4" />
                  </span>
                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wide text-emerald-700 bg-emerald-50 rounded px-2 py-0.5">
                        {typeInfo?.label}
                      </span>
                      <span className="text-xs text-gray-400">{typeInfo?.hint}</span>
                    </div>
                    <input
                      className={input}
                      value={field.label}
                      maxLength={200}
                      placeholder="Question, e.g. Team name"
                      aria-label={`Question ${index + 1} title`}
                      onChange={(e) => update(index, { label: e.target.value })}
                    />
                    <input
                      className={`${input} text-xs`}
                      value={field.help || ''}
                      maxLength={300}
                      placeholder="Help text (optional)"
                      aria-label={`Question ${index + 1} help text`}
                      onChange={(e) => update(index, { help: e.target.value })}
                    />
                    {hasOptions && (
                      <textarea
                        className={`${input} font-mono`}
                        rows={Math.min(8, Math.max(3, (field.options?.length || 0) + 1))}
                        value={(field.options || []).join('\n')}
                        placeholder={'One option per line'}
                        aria-label={`Question ${index + 1} options, one per line`}
                        onChange={(e) => update(index, { options: e.target.value.split('\n').map((o) => o.slice(0, 100)) })}
                      />
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <div className="flex">
                      <button type="button" onClick={() => move(index, index - 1)} disabled={index === 0} className="p-1.5 text-gray-500 hover:text-gray-800 disabled:opacity-30" aria-label={`Move question ${index + 1} up`}>
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button type="button" onClick={() => move(index, index + 1)} disabled={index === fields.length - 1} className="p-1.5 text-gray-500 hover:text-gray-800 disabled:opacity-30" aria-label={`Move question ${index + 1} down`}>
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (full || field.type === 'roll_number') return;
                          const copy = { ...field, id: newField(field.type).id };
                          onChange([...fields.slice(0, index + 1), copy, ...fields.slice(index + 1)]);
                        }}
                        disabled={full || field.type === 'roll_number'}
                        className="p-1.5 text-gray-500 hover:text-gray-800 disabled:opacity-30"
                        aria-label={`Duplicate question ${index + 1}`}
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                      <button type="button" onClick={() => onChange(fields.filter((_, i) => i !== index))} className="p-1.5 text-gray-400 hover:text-red-600" aria-label={`Delete question ${index + 1}`}>
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {field.type !== 'roll_number' && (
                      <label className="inline-flex items-center gap-1.5 text-xs text-gray-600">
                        <input type="checkbox" checked={field.required} onChange={(e) => update(index, { required: e.target.checked })} />
                        Required
                      </label>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {!preview && (
        <div>
          <p className="text-xs font-semibold text-gray-500 mb-2">
            <Plus className="w-3 h-3 inline" /> Add a question {full && `(the most is ${MAX_FIELDS})`}
          </p>
          <div className="flex flex-wrap gap-2">
            {FIELD_TYPES.filter((t) => !(t.type === 'roll_number' && hasRoll)).map((t) => (
              <button
                key={t.type}
                type="button"
                disabled={full}
                onClick={() => add(t.type)}
                title={t.hint}
                className="px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-medium text-gray-700 hover:border-emerald-500 hover:text-emerald-700 disabled:opacity-40"
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
