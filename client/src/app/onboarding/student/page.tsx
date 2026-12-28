'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { studentApi, readError, type StudentProfile, type StudentProfileUpdate } from '../../../../lib/api/student';
import { useAutosave } from '../../../../components/onboarding/useAutosave';
import {
  OnboardingFrame,
  SaveIndicator,
  Field,
  ImagePicker,
  PrimaryButton,
  inputClass,
} from '../../../../components/onboarding/parts';

type Form = { name: string; roll_number: string; year: string; program: string; phone: string };

const FIELD_LABELS: Record<string, string> = { roll_number: 'Roll number', year: 'Year', program: 'Programme' };

export default function StudentOnboardingPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [form, setForm] = useState<Form>({ name: '', roll_number: '', year: '', program: '', phone: '' });
  const [programs, setPrograms] = useState<string[]>([]);
  const [finishing, setFinishing] = useState(false);

  const { status, errors, setErrors, queue, flush } = useAutosave<StudentProfileUpdate, StudentProfile>(
    (patch) => studentApi.updateProfile(patch),
    // Keep the typed text as is; only refresh non-input data from the server.
    (saved) => setProfile(saved),
  );

  useEffect(() => {
    document.title = 'CampusConnect - Set up your profile';
    (async () => {
      const res = await studentApi.profile();
      if (res.status === 401 || res.status === 403) return router.replace('/student-login');
      const data = await res.json();
      if (!data.onboarding_required) return router.replace(`/students/${data.id}/dashboard`);
      setProfile(data);
      setForm({
        name: data.name || '',
        roll_number: data.roll_number || '',
        year: data.year ? String(data.year) : '',
        program: data.program || '',
        phone: data.phone || '',
      });
      const programsRes = await studentApi.programs();
      if (programsRes.ok) setPrograms(await programsRes.json());
    })().catch(() => setErrors({ _form: 'Could not load your profile. Refresh to try again.' }));
  }, [router, setErrors]);

  const change = (key: keyof Form, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    queue({ [key]: key === 'year' ? (value ? Number(value) : null) : value });
  };

  const uploadPhoto = async (file: File) => {
    const res = await studentApi.uploadPhoto(file);
    if (!res.ok) return (await readError(res, 'Upload failed')).message;
    setProfile(await res.json());
    return null;
  };

  const finish = async (e: React.FormEvent) => {
    e.preventDefault();
    const missing = (['roll_number', 'year', 'program'] as const).filter((k) => !form[k].trim());
    if (missing.length) {
      setErrors((prev) => ({
        ...prev,
        ...Object.fromEntries(missing.map((k) => [k, `${FIELD_LABELS[k]} is required`])),
      }));
      return;
    }
    setFinishing(true);
    if (!(await flush())) return setFinishing(false);
    const res = await studentApi.completeOnboarding();
    if (!res.ok) {
      const { message } = await readError(res, 'Could not finish setup');
      setErrors((prev) => ({ ...prev, _form: message }));
      return setFinishing(false);
    }
    const done: StudentProfile = await res.json();
    router.replace(`/students/${done.id}/dashboard`);
  };

  if (!profile) {
    return (
      <OnboardingFrame>
        <div className="flex items-center justify-center py-20 text-gray-400">
          {errors._form ? <p className="text-red-600 text-sm">{errors._form}</p> : <Loader2 className="w-8 h-8 animate-spin" />}
        </div>
      </OnboardingFrame>
    );
  }

  return (
    <OnboardingFrame>
      <h1 className="text-3xl font-bold text-emerald-600 mb-2">Welcome, {form.name.split(' ')[0] || 'there'}!</h1>
      <p className="text-gray-600 mb-8">
        A few details so clubs can recognise you at events and on certificates.
        {profile.university_name && <> You are joining as a student of <b>{profile.university_name}</b>.</>}
      </p>

      <form onSubmit={finish} className="space-y-6" noValidate>
        <ImagePicker src={profile.profile_pic} alt="profile photo" onUpload={uploadPhoto} />

        <Field label="Full name" required error={errors.name}>
          <input className={inputClass(errors.name)} value={form.name} onChange={(e) => change('name', e.target.value)} autoComplete="name" />
        </Field>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <Field label="Roll number" required error={errors.roll_number} hint="As printed on your ID card">
            <input
              className={`${inputClass(errors.roll_number)} uppercase placeholder:normal-case`}
              value={form.roll_number}
              onChange={(e) => change('roll_number', e.target.value)}
              placeholder="e.g. AU2240123"
              autoComplete="off"
            />
          </Field>
          <Field label="Year of study" required error={errors.year}>
            <select className={inputClass(errors.year)} value={form.year} onChange={(e) => change('year', e.target.value)}>
              <option value="">Select year</option>
              {[1, 2, 3, 4, 5, 6].map((y) => (
                <option key={y} value={y}>
                  Year {y}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="Programme / specialisation" required error={errors.program}>
          <input
            className={inputClass(errors.program)}
            value={form.program}
            onChange={(e) => change('program', e.target.value)}
            list="program-options"
            placeholder="e.g. B.Tech CSE"
          />
          <datalist id="program-options">
            {programs.map((p) => (
              <option key={p} value={p} />
            ))}
          </datalist>
        </Field>

        <Field label="Phone" error={errors.phone} hint="Optional. Never shown publicly.">
          <input
            className={inputClass(errors.phone)}
            value={form.phone}
            onChange={(e) => change('phone', e.target.value)}
            inputMode="tel"
            autoComplete="tel"
            placeholder="+91 98765 43210"
          />
        </Field>

        {errors._form && <p className="text-sm text-red-600">{errors._form}</p>}

        <div className="flex items-center justify-between pt-2">
          <SaveIndicator status={status} />
          <PrimaryButton type="submit" busy={finishing}>
            Continue to dashboard
          </PrimaryButton>
        </div>
      </form>
    </OnboardingFrame>
  );
}
