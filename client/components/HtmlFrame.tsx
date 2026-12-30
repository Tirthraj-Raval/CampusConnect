'use client';

/**
 * HtmlFrame
 * ---------------------------------------------------------------------------
 * Renders a club's styled HTML (About page) inside a sandboxed iframe.
 *
 * Why an iframe: clubs can write their own <style> block. Inside the frame that
 * CSS only reaches their own page, so `body { display: none }` or a fixed
 * overlay cannot break the dashboard around it. The sandbox has no
 * allow-scripts, so nothing in the page can run code; allow-same-origin is only
 * there so this component can read the page height (safe without scripts).
 *
 * The server already sanitises on save (server/utils/htmlSanitize.js,
 * sanitizeStyledHtml). We clean again here with the same rules so the live
 * preview matches what will be stored.
 *
 * Template tokens ({{club.name}}, {{event.date}}, ...) are filled in after
 * that clean-up and the result is cleaned once more (lib/templates/tokens.ts).
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import DOMPurify from 'isomorphic-dompurify';
import { DEFAULT_ALLOWED_ATTRS, DEFAULT_ALLOWED_TAGS } from './SafeHtml';
import { hasTokens, renderTokens, type TemplateContext, type TemplateEvent } from '../lib/templates/tokens';
import { useClubContext } from '../lib/templates/useTemplateContext';

const GOOGLE_FONTS_IMPORT = /^@import\s+(url\(\s*)?["']?https:\/\/fonts\.googleapis\.com\/[^"')\s;]*["']?\s*\)?[^;]*;$/i;

/** Same rules as cleanCss on the server: Google Fonts and https/data images only. */
export function cleanCss(css: string) {
  return css
    .replace(/@import[^;]*;?/gi, (rule) => (GOOGLE_FONTS_IMPORT.test(rule.trim()) ? rule : ''))
    .replace(/url\(\s*(["']?)(.*?)\1\s*\)/gi, (match, _quote, target: string) =>
      /^(https:\/\/|data:image\/(png|jpe?g|gif|webp);)/i.test(target.trim()) ? match : 'none',
    )
    .replace(/expression\s*\(|-moz-binding|behavior\s*:/gi, '');
}

export function sanitizeStyledHtml(dirty: string) {
  const clean = DOMPurify.sanitize(dirty, {
    ALLOWED_TAGS: [...DEFAULT_ALLOWED_TAGS, 'style'],
    ALLOWED_ATTR: DEFAULT_ALLOWED_ATTRS,
    ALLOW_DATA_ATTR: true,
    ALLOW_ARIA_ATTR: true,
    // Keeps a leading <style> in the body instead of dropping it.
    FORCE_BODY: true,
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'textarea', 'select', 'option'],
  });
  return clean.replace(/<style>([\s\S]*?)<\/style>/g, (_m, css: string) => `<style>${cleanCss(css)}</style>`);
}

// Sensible defaults so plain HTML (headings, lists, tables) looks right before
// a club writes any CSS. The club's own <style> comes later and wins.
const BASE_CSS = `
*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;overflow-y:hidden}
body{margin:0;display:flow-root;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6;color:#1f2937;overflow-wrap:anywhere;background:transparent}
img,picture,video{max-width:100%;height:auto}
h1,h2,h3,h4{line-height:1.25;color:#111827}
h1{font-size:2em;margin:.6em 0 .4em}
h2{font-size:1.5em;margin:1em 0 .4em}
h3{font-size:1.2em;margin:1em 0 .3em}
p{margin:0 0 1em}
ul,ol{margin:0 0 1em;padding-left:1.5em}
a{color:#059669}
blockquote{margin:1em 0;padding-left:1em;border-left:4px solid #a7f3d0;color:#4b5563}
table{border-collapse:collapse;margin:0 0 1em}
th,td{border:1px solid #e5e7eb;padding:6px 10px;text-align:left}
hr{border:0;border-top:1px solid #e5e7eb;margin:1.5em 0}
code,pre{font-family:ui-monospace,Consolas,monospace;font-size:.9em}
pre{background:#f3f4f6;padding:12px;border-radius:8px;overflow-x:auto}
.cc-members{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:20px;margin:16px 0}
.cc-member{margin:0;text-align:center}
.cc-member img{display:block;width:96px;height:96px;margin:0 auto 10px;border-radius:50%;object-fit:cover;background:#e5e7eb;box-shadow:0 4px 14px rgba(0,0,0,.08)}
.cc-member strong{display:block;font-size:15px;line-height:1.3}
.cc-member span{display:block;font-size:13px;opacity:.7}
`;

type Props = {
  html: string | null | undefined;
  className?: string;
  /** Height before the page has been measured. */
  minHeight?: number;
  title?: string;
  /** Club whose name, logo and committee fill the {{club.*}} tokens. */
  clubId?: string | null;
  /** Unsaved club details (editor drafts) that win over the loaded ones. */
  club?: NonNullable<TemplateContext['club']>;
  /** Event that fills the {{event.*}} tokens. */
  event?: TemplateEvent | null;
  /** Editor preview: missing values show sample text. */
  preview?: boolean;
  /** Bump to reload club data (e.g. after a committee change). */
  refreshKey?: number;
};

export default function HtmlFrame({
  html,
  className,
  minHeight = 80,
  title = 'Club page',
  clubId,
  club,
  event,
  preview = false,
  refreshKey = 0,
}: Props) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(minHeight);
  const [origin, setOrigin] = useState('');
  const needsTokens = hasTokens(html);
  const clubContext = useClubContext(needsTokens ? clubId : null, refreshKey);
  // Wait for club data instead of flashing raw {{tokens}} at students.
  const waiting = needsTokens && Boolean(clubId) && !clubContext;

  useEffect(() => setOrigin(window.location.origin), []);

  const srcDoc = useMemo(() => {
    let clean = html ? sanitizeStyledHtml(html) : '';
    if (needsTokens) {
      const loaded = clubContext || {};
      const merged = club ? { ...(loaded.club || {}), ...club } : loaded.club;
      clean = sanitizeStyledHtml(renderTokens(clean, { ...loaded, club: merged, event, origin }, preview));
    }
    // <base target="_blank">: links open in a new tab instead of inside the frame.
    return `<!doctype html><html><head><meta charset="utf-8"><base target="_blank"><style>${BASE_CSS}</style></head><body>${clean}</body></html>`;
  }, [html, needsTokens, clubContext, club, event, origin, preview]);

  useEffect(() => {
    const iframe = frame.current;
    if (!iframe) return;
    let observer: ResizeObserver | null = null;

    const measure = () => {
      const body = iframe.contentDocument?.body;
      if (body) setHeight(Math.max(minHeight, Math.ceil(body.getBoundingClientRect().height)));
    };
    const attach = () => {
      observer?.disconnect();
      const body = iframe.contentDocument?.body;
      if (!body) return;
      measure();
      // Fires as images and fonts load, and when a hidden parent becomes visible.
      observer = new ResizeObserver(measure);
      observer.observe(body);
    };

    iframe.addEventListener('load', attach);
    if (iframe.contentDocument?.readyState === 'complete') attach();
    return () => {
      iframe.removeEventListener('load', attach);
      observer?.disconnect();
    };
  }, [srcDoc, minHeight]);

  if (!html || waiting) return null;

  return (
    <iframe
      ref={frame}
      title={title}
      srcDoc={srcDoc}
      sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      className={className}
      style={{ width: '100%', height, border: 'none', display: 'block', colorScheme: 'light' }}
    />
  );
}
