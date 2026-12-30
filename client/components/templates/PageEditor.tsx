'use client';

import { useEffect, useRef, useState } from 'react';
import { BookOpen, ChevronDown, LayoutTemplate } from 'lucide-react';
import HtmlFrame from '../HtmlFrame';
import TemplatePicker from './TemplatePicker';
import { confirmAction } from '../dashboard/shared/ConfirmDialog';
import { TOKENS, type TemplateContext, type TemplateEvent } from '../../lib/templates/tokens';
import type { TemplateKind } from '../../lib/templates/starters';

export const PAGE_HTML_LIMIT = 100000;

const inputClass = (error?: string) =>
  `w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition ${
    error ? 'border-red-400' : 'border-gray-300'
  }`;

function Guide({ kind, onInsert }: { kind: TemplateKind; onInsert: (token: string) => void }) {
  const tokens = TOKENS.filter((t) => kind === 'event' || t.scope === 'club');
  return (
    <div className="text-sm text-gray-600 space-y-4">
      <div className="space-y-2">
        <p>
          Start from a template, or paste one <code className="text-emerald-700">&lt;section&gt;</code> with a{' '}
          <code className="text-emerald-700">&lt;style&gt;</code> block at the top and style it with class names:
        </p>
        <pre className="bg-gray-900 text-gray-100 rounded-lg p-3 text-xs overflow-x-auto">{`<section class="page">
  <style>
    .hero { padding: 32px; background: #ecfdf5; border-radius: 16px; }
    .hero h1 { color: #047857; }
  </style>
  <div class="hero">
    <h1>{{club.name}}</h1>
    <p>{{club.description}}</p>
  </div>
</section>`}</pre>
      </div>

      <div>
        <p className="font-semibold text-gray-700 mb-2">Tokens (filled in with your real details)</p>
        <p className="text-xs text-gray-500 mb-2">Click one to insert it where your cursor is.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {tokens.map((t) => (
            <button
              key={t.token}
              type="button"
              onClick={() => onInsert(t.token)}
              className="text-left px-3 py-2 rounded-lg bg-white border border-gray-200 hover:border-emerald-400 hover:bg-emerald-50"
            >
              <code className="text-emerald-700 text-xs">{t.token}</code>
              <span className="block text-xs text-gray-500">{t.label}</span>
            </button>
          ))}
        </div>
        {kind === 'about' && (
          <p className="text-xs text-gray-500 mt-2">Event tokens only work on event pages.</p>
        )}
      </div>

      <ul className="list-disc pl-5 space-y-1">
        <li>Your CSS only applies to this page. It cannot change the rest of CampusConnect, so any class names are fine.</li>
        <li>
          Write plain CSS. Tailwind or Bootstrap class names do nothing here. Grid, flexbox, gradients, shadows and{' '}
          <code>@media</code> queries all work.
        </li>
        <li>
          Fonts: Google Fonts via <code>@import url(&apos;https://fonts.googleapis.com/...&apos;)</code> as the first line
          in your <code>&lt;style&gt;</code>.
        </li>
        <li>
          Images must be <code>https://</code> links. <code>{'{{club.members}}'}</code> adds your committee with photos;
          style it with <code>.cc-member</code>.
        </li>
        <li>
          Removed when you save: <code>&lt;script&gt;</code>, iframes and video embeds, forms and buttons, and attributes
          like <code>onclick</code>. Links open in a new tab.
        </li>
        <li>The page is shown about 800px wide on laptops and narrower on phones, so let grids wrap.</li>
      </ul>
    </div>
  );
}

/** HTML editor for club About pages and event pages: guide, tokens, templates, live preview. */
export default function PageEditor({
  value,
  onChange,
  error,
  kind,
  clubId,
  club,
  event,
  refreshKey,
  compact = false,
}: {
  value: string;
  onChange: (html: string) => void;
  error?: string;
  kind: TemplateKind;
  clubId?: string | null;
  /** Unsaved club details to show in the preview. */
  club?: NonNullable<TemplateContext['club']>;
  event?: TemplateEvent | null;
  refreshKey?: number;
  /** Stack editor and preview (for narrow places such as the event modal). */
  compact?: boolean;
}) {
  const [showGuide, setShowGuide] = useState(!value.trim());
  const [picking, setPicking] = useState(false);
  const [preview, setPreview] = useState(value);
  const textarea = useRef<HTMLTextAreaElement>(null);

  // Rebuilding the preview frame on every keystroke flickers, so wait for a pause.
  useEffect(() => {
    const t = setTimeout(() => setPreview(value), 400);
    return () => clearTimeout(t);
  }, [value]);

  const insert = (token: string) => {
    const el = textarea.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    onChange(value.slice(0, start) + token + value.slice(end));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + token.length, start + token.length);
    });
  };

  const pick = (html: string) => {
    if (value.trim() && !confirmAction('Replace your current page with this template?')) return;
    onChange(html);
    setPicking(false);
  };

  const height = compact ? 'h-72' : 'h-[28rem]';

  return (
    <div className="space-y-4">
      <div className="border border-emerald-100 bg-emerald-50/50 rounded-xl">
        <button
          type="button"
          onClick={() => setShowGuide((s) => !s)}
          className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold text-emerald-800"
          aria-expanded={showGuide}
        >
          <span className="inline-flex items-center gap-2">
            <BookOpen className="w-4 h-4" /> How to write this page
          </span>
          <ChevronDown className={`w-4 h-4 transition ${showGuide ? 'rotate-180' : ''}`} />
        </button>
        {showGuide && (
          <div className="px-4 pb-4">
            <Guide kind={kind} onInsert={insert} />
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => setPicking(true)}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
      >
        <LayoutTemplate className="w-4 h-4" /> Browse templates
      </button>

      <div className={`grid grid-cols-1 ${compact ? '' : 'lg:grid-cols-2'} gap-6`}>
        <label className="block">
          <span className="block text-sm font-semibold text-gray-700 mb-2">HTML</span>
          <textarea
            ref={textarea}
            className={`${inputClass(error)} ${height} font-mono text-xs leading-5`}
            value={value}
            maxLength={PAGE_HTML_LIMIT}
            spellCheck={false}
            onChange={(e) => onChange(e.target.value)}
            placeholder={'<section class="page">\n  <style>\n    .hero { ... }\n  </style>\n  ...\n</section>'}
          />
          {error ? (
            <span className="block text-xs text-red-600 mt-1">{error}</span>
          ) : (
            <span className="block text-xs text-gray-400 mt-1">
              {value.length.toLocaleString()} / {PAGE_HTML_LIMIT.toLocaleString()} characters
            </span>
          )}
        </label>
        <div>
          <span className="block text-sm font-semibold text-gray-700 mb-2">Live preview</span>
          <div className={`border border-gray-200 rounded-xl p-4 ${height} overflow-auto bg-white`}>
            {preview.trim() ? (
              <HtmlFrame
                html={preview}
                clubId={clubId}
                club={club}
                event={event}
                refreshKey={refreshKey}
                preview
                title="Page preview"
              />
            ) : (
              <p className="text-sm text-gray-400">Pick a template or start typing to see your page here.</p>
            )}
          </div>
        </div>
      </div>

      {picking && (
        <TemplatePicker
          kind={kind}
          clubId={clubId}
          event={event}
          club={club}
          onPick={(t) => pick(t.html)}
          onClose={() => setPicking(false)}
        />
      )}
    </div>
  );
}
