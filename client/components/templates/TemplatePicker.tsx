'use client';

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import HtmlFrame from '../HtmlFrame';
import { STARTER_TEMPLATES, type StarterTemplate, type TemplateKind } from '../../lib/templates/starters';
import type { TemplateContext, TemplateEvent } from '../../lib/templates/tokens';

/** Full-screen picker with a live, scaled-down preview of each starter template. */
export default function TemplatePicker({
  kind,
  clubId,
  club,
  event,
  onPick,
  onClose,
}: {
  kind: TemplateKind;
  clubId?: string | null;
  club?: NonNullable<TemplateContext['club']>;
  event?: TemplateEvent | null;
  onPick: (template: StarterTemplate) => void;
  onClose: () => void;
}) {
  const templates = STARTER_TEMPLATES.filter((t) => t.kind === kind);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Portal: the event modal is animated with a transform, which would trap a
  // position:fixed child inside it.
  return createPortal(
    <div
      className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Choose a template"
    >
      <div
        className="bg-white rounded-2xl w-full max-w-5xl max-h-[88vh] overflow-y-auto p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xl font-bold text-gray-800">Choose a template</h2>
            <p className="text-sm text-gray-500">
              Previews use your real {kind === 'event' ? 'event and club' : 'club'} details. You can change everything
              after picking one.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center"
            aria-label="Close"
          >
            <X className="w-4 h-4 text-gray-600" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {templates.map((t) => (
            <div key={t.id} className="border border-gray-200 rounded-xl overflow-hidden flex flex-col">
              {/* Rendered at 2.5x width and scaled down, so it looks like a real page. */}
              <div className="relative h-48 overflow-hidden bg-gray-50 pointer-events-none" aria-hidden="true">
                <div className="absolute top-0 left-0 w-[250%] origin-top-left scale-[0.4] p-4">
                  <HtmlFrame html={t.html} clubId={clubId} club={club} event={event} preview title={`${t.name} preview`} />
                </div>
              </div>
              <div className="p-4 flex flex-col gap-3 flex-1">
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-800">{t.name}</h3>
                  <p className="text-sm text-gray-500">{t.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onPick(t)}
                  className="w-full px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
                >
                  Use this template
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
}
