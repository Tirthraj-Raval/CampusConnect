'use client';

import { useEffect, useState } from 'react';
import { BookOpen, ChevronDown, Copy, Wand2 } from 'lucide-react';
import HtmlFrame from '../HtmlFrame';
import { confirmAction } from '../dashboard/shared/ConfirmDialog';
import { inputClass } from './parts';

export const ABOUT_HTML_LIMIT = 100000;

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

/** A complete example that shows the expected shape: one <section>, a <style> block, class names. */
export function starterAboutHtml(clubName: string) {
  return `<section class="club">
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&display=swap');

    .club { font-family: 'Poppins', system-ui, sans-serif; color: #1f2937; }
    .hero {
      padding: 40px 28px;
      border-radius: 20px;
      color: #ffffff;
      background: linear-gradient(135deg, #059669, #0ea5e9);
    }
    .hero h1 { margin: 0 0 8px; font-size: 32px; color: #ffffff; }
    .hero p { margin: 0; max-width: 560px; opacity: 0.9; }

    .club h2 { margin: 32px 0 12px; font-size: 22px; }
    .cards {
      display: grid;
      gap: 16px;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    }
    .card { padding: 18px; border-radius: 14px; background: #f0fdf4; border: 1px solid #bbf7d0; }
    .card h3 { margin: 0 0 6px; font-size: 17px; color: #047857; }
    .card p { margin: 0; font-size: 14px; color: #4b5563; }

    .join { margin-top: 32px; padding: 24px; border-radius: 16px; background: #f8fafc; text-align: center; }
    .join p { margin: 6px 0 0; }
    .button {
      display: inline-block;
      margin-top: 14px;
      padding: 10px 22px;
      border-radius: 999px;
      background: #059669;
      color: #ffffff;
      font-weight: 600;
      text-decoration: none;
    }

    @media (max-width: 480px) {
      .hero { padding: 28px 20px; }
      .hero h1 { font-size: 26px; }
    }
  </style>

  <div class="hero">
    <h1>${escapeHtml(clubName)}</h1>
    <p>One line about what your club does and who it is for.</p>
  </div>

  <h2>What we do</h2>
  <div class="cards">
    <div class="card"><h3>Workshops</h3><p>Hands-on sessions every month.</p></div>
    <div class="card"><h3>Projects</h3><p>Build real things in small teams.</p></div>
    <div class="card"><h3>Events</h3><p>Talks, hackathons and meetups.</p></div>
  </div>

  <div class="join">
    <strong>Want to join?</strong>
    <p>Follow us on CampusConnect to hear about our next event.</p>
    <a class="button" href="https://instagram.com/yourclub">Say hello</a>
  </div>
</section>`;
}

function Guide() {
  return (
    <div className="text-sm text-gray-600 space-y-3">
      <p>
        Paste one <code className="text-emerald-700">&lt;section&gt;</code> with a{' '}
        <code className="text-emerald-700">&lt;style&gt;</code> block at the top, then style it with class names:
      </p>
      <pre className="bg-gray-900 text-gray-100 rounded-lg p-3 text-xs overflow-x-auto">{`<section class="club">
  <style>
    .hero { padding: 32px; background: #ecfdf5; border-radius: 16px; }
    .hero h1 { color: #047857; }
  </style>
  <div class="hero">
    <h1>Robotics Club</h1>
    <p>We build robots every weekend.</p>
  </div>
</section>`}</pre>
      <ul className="list-disc pl-5 space-y-1">
        <li>
          Your CSS only applies to your About page. It cannot change the rest of CampusConnect, so any class names are
          fine.
        </li>
        <li>
          Write plain CSS. Tailwind or Bootstrap class names do nothing here. Grid, flexbox, gradients, shadows and{' '}
          <code>@media</code> queries all work.
        </li>
        <li>
          Fonts: Google Fonts via <code>@import url(&apos;https://fonts.googleapis.com/...&apos;)</code> as the first
          line in your <code>&lt;style&gt;</code>.
        </li>
        <li>
          Images must be <code>https://</code> links (for example your logo or a photo hosted elsewhere). Links open in
          a new tab.
        </li>
        <li>
          Removed when you save: <code>&lt;script&gt;</code>, iframes and video embeds, forms and buttons, and
          attributes like <code>onclick</code>.
        </li>
        <li>The page is shown about 800px wide on laptops and narrower on phones, so let grids wrap.</li>
      </ul>
    </div>
  );
}

export default function AboutEditor({
  value,
  onChange,
  error,
  clubName,
}: {
  value: string;
  onChange: (html: string) => void;
  error?: string;
  clubName: string;
}) {
  const [showGuide, setShowGuide] = useState(!value.trim());
  const [preview, setPreview] = useState(value);
  const [copied, setCopied] = useState(false);

  // Rebuilding the preview frame on every keystroke flickers, so wait for a pause.
  useEffect(() => {
    const t = setTimeout(() => setPreview(value), 400);
    return () => clearTimeout(t);
  }, [value]);

  const insertStarter = () => {
    if (value.trim() && !confirmAction('Replace your current About page with the starter example?')) return;
    onChange(starterAboutHtml(clubName));
  };

  const copyStarter = async () => {
    await navigator.clipboard?.writeText(starterAboutHtml(clubName));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-4">
      <div className="border border-emerald-100 bg-emerald-50/50 rounded-xl">
        <button
          type="button"
          onClick={() => setShowGuide((s) => !s)}
          className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold text-emerald-800"
        >
          <span className="inline-flex items-center gap-2">
            <BookOpen className="w-4 h-4" /> How to write your About page
          </span>
          <ChevronDown className={`w-4 h-4 transition ${showGuide ? 'rotate-180' : ''}`} />
        </button>
        {showGuide && (
          <div className="px-4 pb-4">
            <Guide />
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={insertStarter}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
        >
          <Wand2 className="w-4 h-4" /> Use starter example
        </button>
        <button
          type="button"
          onClick={copyStarter}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-gray-300 text-gray-600 text-sm font-semibold hover:bg-gray-50"
        >
          <Copy className="w-4 h-4" /> {copied ? 'Copied' : 'Copy example'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <label className="block">
          <span className="block text-sm font-semibold text-gray-700 mb-2">HTML</span>
          <textarea
            className={`${inputClass(error)} h-[28rem] font-mono text-xs leading-5`}
            value={value}
            maxLength={ABOUT_HTML_LIMIT}
            spellCheck={false}
            onChange={(e) => onChange(e.target.value)}
            placeholder={'<section class="club">\n  <style>\n    .hero { ... }\n  </style>\n  ...\n</section>'}
          />
          {error ? (
            <span className="block text-xs text-red-600 mt-1">{error}</span>
          ) : (
            <span className="block text-xs text-gray-400 mt-1">
              {value.length.toLocaleString()} / {ABOUT_HTML_LIMIT.toLocaleString()} characters
            </span>
          )}
        </label>
        <div>
          <span className="block text-sm font-semibold text-gray-700 mb-2">Live preview</span>
          <div className="border border-gray-200 rounded-xl p-4 h-[28rem] overflow-auto bg-white">
            {preview.trim() ? (
              <HtmlFrame html={preview} title="About page preview" />
            ) : (
              <p className="text-sm text-gray-400">Start typing, or use the starter example, to see your page here.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
