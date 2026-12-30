'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowLeft, ArrowRight, Check, Loader2 } from 'lucide-react';
import { apiFetch } from '../../../../lib/api/http';
import { readError } from '../../../../lib/api/student';
import { clubApi, CLUB_SETUP_STEPS, type ClubSetupUpdate } from '../../../../lib/api/club';
import type { ClubData, ClubMember } from '../../../../components/dashboard/club/types';
import CommitteeEditor from '../../../../components/committee/CommitteeEditor';
import { useAutosave } from '../../../../components/onboarding/useAutosave';
import PageEditor from '../../../../components/templates/PageEditor';
import { confirmAction } from '../../../../components/dashboard/shared/ConfirmDialog';
import {
  OnboardingFrame,
  SaveIndicator,
  Field,
  ImagePicker,
  PrimaryButton,
  SecondaryButton,
  inputClass,
} from '../../../../components/onboarding/parts';

const STEPS = ['Logo & description', 'About page', 'Committee', 'Social links', 'Review & publish'];
const SOCIALS: { key: string; label: string; placeholder: string }[] = [
  { key: 'website', label: 'Website', placeholder: 'https://yourclub.example' },
  { key: 'instagram', label: 'Instagram', placeholder: 'https://instagram.com/yourclub' },
  { key: 'linkedin', label: 'LinkedIn', placeholder: 'https://linkedin.com/company/yourclub' },
  { key: 'x', label: 'X (Twitter)', placeholder: 'https://x.com/yourclub' },
  { key: 'youtube', label: 'YouTube', placeholder: 'https://youtube.com/@yourclub' },
];
// Editing a published club shows the first four sections (no Review step).
const EDIT_STEPS = 4;
// /onboarding/club?step=about opens a step directly (used by the dashboard).
const STEP_PARAM: Record<string, number> = { logo: 0, about: 1, committee: 2, links: 3 };

export default function ClubSetupPage() {
  const router = useRouter();
  const [club, setClub] = useState<ClubData | null>(null);
  const [step, setStep] = useState(0);
  const [description, setDescription] = useState('');
  const [aboutHtml, setAboutHtml] = useState('');
  const [links, setLinks] = useState<Record<string, string>>({});
  const [committee, setCommittee] = useState<ClubMember[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Editing a published club: logo waits for Save changes like everything else.
  const [pendingLogo, setPendingLogo] = useState<{ file: File; url: string } | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  // Bumped after committee changes so {{club.members}} in the preview reloads.
  const [committeeVersion, setCommitteeVersion] = useState(0);

  // A published club is live, so edits are held until Save changes (and can be
  // discarded). A club still in setup autosaves, since nobody can see it yet.
  const editing = Boolean(club?.setup_completed_at);

  const { status, errors, setErrors, queue, flush, dirty: fieldsDirty, discard } = useAutosave<ClubSetupUpdate, ClubData>(
    (patch) => (club ? clubApi.saveSetup(club.id, patch) : Promise.reject(new Error('not loaded'))),
    (saved) => setClub(saved),
    700,
    editing,
  );
  const dirty = fieldsDirty || Boolean(pendingLogo);

  // Warn before closing the tab with unsaved edits.
  useEffect(() => {
    if (!editing || !dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [editing, dirty]);

  useEffect(() => () => {
    if (pendingLogo) URL.revokeObjectURL(pendingLogo.url);
  }, [pendingLogo]);

  // A rejected save can be about a field on another tab: open that tab.
  useEffect(() => {
    if (!editing) return;
    const first = Object.keys(errors).find((k) => k !== '_form');
    if (!first) return;
    if (first === 'description') setStep(0);
    else if (first === 'about_html') setStep(1);
    else if (first.startsWith('social_links')) setStep(3);
  }, [errors, editing]);

  useEffect(() => {
    document.title = 'CampusConnect - Club setup';
    (async () => {
      const me = await apiFetch('/api/auth/me');
      if (!me.ok) return router.replace('/club-login');
      const session = await me.json();
      if (session.type !== 'club') return router.replace('/club-login');
      const [clubRes, committeeRes] = await Promise.all([
        clubApi.details(session.user.id),
        clubApi.members(session.user.id),
      ]);
      if (!clubRes.ok) throw new Error('club');
      const data: ClubData = await clubRes.json();
      setClub(data);
      setDescription(data.description || '');
      setAboutHtml(data.about_html || '');
      setLinks(data.social_links || {});
      if (committeeRes.ok) setCommittee(await committeeRes.json());
      // Resume where the club left off, or open the step the link asked for.
      const wanted = STEP_PARAM[new URLSearchParams(window.location.search).get('step') || ''];
      if (wanted !== undefined && (data.setup_completed_at || wanted <= (data.setup_step || 0))) setStep(wanted);
      else setStep(data.setup_completed_at ? 0 : Math.min(data.setup_step || 0, CLUB_SETUP_STEPS - 1));
    })().catch(() => setLoadError('Could not load your club. Refresh to try again.'));
  }, [router]);

  const go = async (next: number) => {
    if (!club) return;
    if (editing) {
      // Switching tabs keeps the unsaved draft; nothing is sent.
      setStep(next);
      return;
    }
    // Moving forward marks the current step as done (progress never goes back).
    if (next > step) queue({ setup_step: Math.min(next, CLUB_SETUP_STEPS) });
    if (!(await flush())) return;
    setStep(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const saveAndExit = async () => {
    if (!club) return;
    setBusy(true);
    if (await flush()) router.push(`/clubs/${club.id}/dashboard`);
    setBusy(false);
  };

  const publish = async () => {
    if (!club) return;
    setBusy(true);
    if (!(await flush())) return setBusy(false);
    const res = await clubApi.publish(club.id);
    if (!res.ok) {
      const { message, field } = await readError(res, 'Could not publish');
      setErrors((prev) => ({ ...prev, [field || '_form']: message }));
      if (field === 'description') setStep(0);
      return setBusy(false);
    }
    router.push(`/clubs/${club.id}/dashboard`);
  };

  const saveChanges = async () => {
    if (!club) return;
    setBusy(true);
    setSavedNotice(false);
    let ok = await flush();
    if (ok && pendingLogo) {
      const res = await clubApi.uploadLogo(club.id, pendingLogo.file);
      if (res.ok) {
        setClub(await res.json());
        setPendingLogo(null);
      } else {
        const { message } = await readError(res, 'Logo upload failed');
        setErrors((prev) => ({ ...prev, _form: `Logo: ${message}` }));
        ok = false;
      }
    }
    setBusy(false);
    if (ok) setSavedNotice(true);
  };

  const discardChanges = () => {
    if (!club || !confirmAction('Discard your unsaved changes?')) return;
    discard();
    setPendingLogo(null);
    setDescription(club.description || '');
    setAboutHtml(club.about_html || '');
    setLinks(club.social_links || {});
    setSavedNotice(false);
  };

  const leave = () => {
    if (!club) return;
    if (dirty && !confirmAction('You have unsaved changes. Leave without saving?')) return;
    router.push(`/clubs/${club.id}/dashboard`);
  };

  const uploadLogo = async (file: File) => {
    if (!club) return 'Not loaded';
    if (editing) {
      setPendingLogo({ file, url: URL.createObjectURL(file) });
      setSavedNotice(false);
      return null;
    }
    const res = await clubApi.uploadLogo(club.id, file);
    if (!res.ok) return (await readError(res, 'Upload failed')).message;
    setClub(await res.json());
    return null;
  };

  if (!club) {
    return (
      <OnboardingFrame wide>
        <div className="flex items-center justify-center py-20 text-gray-400">
          {loadError ? <p className="text-red-600 text-sm">{loadError}</p> : <Loader2 className="w-8 h-8 animate-spin" />}
        </div>
      </OnboardingFrame>
    );
  }

  return (
    <OnboardingFrame wide>
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-emerald-600">{editing ? 'Edit club profile' : 'Set up your club'}</h1>
          <p className="text-gray-600 mt-1">{club.name}</p>
        </div>
        {editing ? (
          <EditIndicator dirty={dirty} saving={busy} saved={savedNotice} failed={status === 'error'} />
        ) : (
          <SaveIndicator status={status} />
        )}
      </div>

      {/* Step indicator */}
      <ol className={`grid ${editing ? 'grid-cols-4' : 'grid-cols-5'} gap-2 mb-8`}>
        {(editing ? STEPS.slice(0, EDIT_STEPS) : STEPS).map((label, i) => {
          const done = editing || i < (club.setup_step || 0);
          return (
            <li key={label}>
              <button type="button" onClick={() => go(i)} className="w-full text-left group">
                <span
                  className={`block h-1.5 rounded-full mb-2 transition ${
                    i === step ? 'bg-emerald-500' : done ? 'bg-emerald-200' : 'bg-gray-200'
                  }`}
                />
                <span className={`text-xs font-medium flex items-center gap-1 ${i === step ? 'text-emerald-700' : 'text-gray-500'}`}>
                  {done && i !== step && <Check className="w-3 h-3" />}
                  <span className="hidden sm:inline">{label}</span>
                  <span className="sm:hidden">{i + 1}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="min-h-[320px]">
        {step === 0 && (
          <div className="space-y-6">
            <ImagePicker src={pendingLogo?.url ?? club.logo_url} alt="club logo" onUpload={uploadLogo} />
            <Field
              label="Short description"
              required
              error={errors.description}
              hint={`Shown in the club directory and search. ${description.length}/1000`}
            >
              <textarea
                className={`${inputClass(errors.description)} h-32`}
                value={description}
                maxLength={1000}
                onChange={(e) => {
                  setDescription(e.target.value);
                  queue({ description: e.target.value });
                }}
                placeholder="What does your club do, and who should join?"
              />
            </Field>
          </div>
        )}

        {step === 1 && (
          <PageEditor
            kind="about"
            clubId={club.id}
            club={{ description }}
            refreshKey={committeeVersion}
            value={aboutHtml}
            error={errors.about_html}
            onChange={(html) => {
              setAboutHtml(html);
              queue({ about_html: html });
            }}
          />
        )}

        {step === 2 && (
          <div className="space-y-4">
            <p className="text-gray-600 text-sm">
              The people who run the club, shown on your club page. You can skip this and do it later from the
              Committee tab.
              {editing && ' Committee changes are saved as you make them and are not part of Save or Discard.'}
            </p>
            <CommitteeEditor
              clubId={club.id}
              members={committee}
              onChange={(members) => {
                setCommittee(members);
                setCommitteeVersion((v) => v + 1);
              }}
            />
          </div>
        )}

        {step === 3 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {SOCIALS.map(({ key, label, placeholder }) => (
              <Field key={key} label={label} error={errors['social_links.' + key]}>
                <input
                  className={inputClass(errors['social_links.' + key])}
                  value={links[key] || ''}
                  placeholder={placeholder}
                  inputMode="url"
                  onChange={(e) => {
                    const next = { ...links, [key]: e.target.value };
                    setLinks(next);
                    queue({ social_links: next });
                  }}
                />
              </Field>
            ))}
          </div>
        )}

        {step === 4 && (
          <ReviewStep
            club={club}
            committeeCount={committee.length}
            linkCount={Object.keys(club.social_links || {}).length}
            onEdit={go}
          />
        )}
      </div>

      {errors._form && <p className="text-sm text-red-600 mt-4">{errors._form}</p>}

      {editing && (
        // Edit mode: step straight to the next or previous section, change only
        // that, then save. The draft is kept while moving between sections.
        <nav className="flex flex-wrap items-center justify-between gap-3 mt-8" aria-label="Sections">
          {step > 0 ? (
            <button
              type="button"
              onClick={() => go(step - 1)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50"
            >
              <ArrowLeft className="w-4 h-4" /> {STEPS[step - 1]}
            </button>
          ) : (
            <span />
          )}
          {step < EDIT_STEPS - 1 && (
            <button
              type="button"
              onClick={() => go(step + 1)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-emerald-200 bg-emerald-50 text-sm font-semibold text-emerald-700 hover:bg-emerald-100"
            >
              Next: {STEPS[step + 1]} <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </nav>
      )}

      {editing ? (
        <div className="flex flex-wrap items-center justify-between gap-3 mt-6 pt-6 border-t border-gray-100">
          <SecondaryButton type="button" onClick={leave} disabled={busy}>
            Back to dashboard
          </SecondaryButton>
          <div className="flex gap-3">
            <SecondaryButton type="button" onClick={discardChanges} disabled={!dirty || busy}>
              Discard changes
            </SecondaryButton>
            <PrimaryButton type="button" onClick={saveChanges} busy={busy} disabled={!dirty}>
              Save changes
            </PrimaryButton>
          </div>
        </div>
      ) : (
      <div className="flex flex-wrap items-center justify-between gap-3 mt-8 pt-6 border-t border-gray-100">
        <SecondaryButton type="button" onClick={saveAndExit} disabled={busy}>
          Save and exit
        </SecondaryButton>
        <div className="flex gap-3">
          {step > 0 && (
            <SecondaryButton type="button" onClick={() => go(step - 1)}>
              Back
            </SecondaryButton>
          )}
          {step < STEPS.length - 1 ? (
            <PrimaryButton type="button" onClick={() => go(step + 1)}>
              Next
            </PrimaryButton>
          ) : (
            <PrimaryButton type="button" onClick={publish} busy={busy}>
              Publish club
            </PrimaryButton>
          )}
        </div>
      </div>
      )}
    </OnboardingFrame>
  );
}

function EditIndicator({ dirty, saving, saved, failed }: { dirty: boolean; saving: boolean; saved: boolean; failed: boolean }) {
  if (saving)
    return (
      <span className="text-xs text-gray-500 inline-flex items-center gap-1">
        <Loader2 className="w-3 h-3 animate-spin" /> Saving...
      </span>
    );
  if (failed && dirty)
    return (
      <span className="text-xs text-red-600 inline-flex items-center gap-1">
        <AlertCircle className="w-3 h-3" /> Not saved, check the highlighted fields
      </span>
    );
  if (dirty) return <span className="text-xs font-semibold text-amber-600">Unsaved changes</span>;
  if (saved)
    return (
      <span className="text-xs text-emerald-600 inline-flex items-center gap-1">
        <Check className="w-3 h-3" /> All changes saved
      </span>
    );
  return <span className="text-xs text-gray-400">Changes are saved when you press Save changes</span>;
}

function ReviewStep({
  club,
  committeeCount,
  linkCount,
  onEdit,
}: {
  club: ClubData;
  committeeCount: number;
  linkCount: number;
  onEdit: (step: number) => void;
}) {
  const rows = [
    { step: 0, label: 'Logo', ok: Boolean(club.logo_url), value: club.logo_url ? 'Uploaded' : 'Not added (optional)' },
    { step: 0, label: 'Description', ok: Boolean(club.description?.trim()), value: club.description?.trim() || 'Required before publishing', required: true },
    { step: 1, label: 'About page', ok: Boolean(club.about_html), value: club.about_html ? 'Written' : 'Not added (optional)' },
    { step: 2, label: 'Committee', ok: committeeCount > 0, value: `${committeeCount} member${committeeCount === 1 ? '' : 's'}` },
    { step: 3, label: 'Social links', ok: linkCount > 0, value: `${linkCount} link${linkCount === 1 ? '' : 's'}` },
  ];
  return (
    <div className="space-y-3">
      <p className="text-gray-600 text-sm mb-4">
        Publishing lists your club in the directory and search. You can change everything later.
      </p>
      {rows.map((row) => (
        <div key={row.label} className="flex items-start justify-between gap-4 bg-gray-50 rounded-xl px-4 py-3">
          <div className="flex items-start gap-3">
            <span
              className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center ${
                row.ok ? 'bg-emerald-500 text-white' : row.required ? 'bg-red-100 text-red-500' : 'bg-gray-200 text-gray-400'
              }`}
            >
              <Check className="w-3 h-3" />
            </span>
            <div>
              <p className="font-medium text-gray-800">{row.label}</p>
              <p className={`text-sm ${!row.ok && row.required ? 'text-red-600' : 'text-gray-500'} line-clamp-2`}>{row.value}</p>
            </div>
          </div>
          <button type="button" onClick={() => onEdit(row.step)} className="text-sm text-emerald-600 font-semibold hover:underline">
            Edit
          </button>
        </div>
      ))}
    </div>
  );
}
