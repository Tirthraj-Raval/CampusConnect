'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Camera, Check, Link2, Loader2, Pencil, Search, Trash2, UserPlus, X } from 'lucide-react';
import { clubApi } from '../../lib/api/club';
import { readError } from '../../lib/api/student';
import { confirmAction } from '../dashboard/shared/ConfirmDialog';
import type { ClubMember, User } from '../dashboard/club/types';

// Suggestions only: clubs type their own titles.
const ROLE_SUGGESTIONS = [
  'Overall Coordinator',
  'President',
  'Vice President',
  'Secretary',
  'Joint Secretary',
  'Treasurer',
  'Tech Lead',
  'Dev Lead',
  'CP Lead',
  'Design Head',
  'Events Head',
  'Marketing Head',
  'Content Lead',
  'Faculty Advisor',
  'Member',
];
const MAX_MEMBERS = 60;
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

const field =
  'w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500';

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('') || '?'
  );
}

export function MemberAvatar({ member, size = 'w-14 h-14' }: { member: Pick<ClubMember, 'name' | 'photo'>; size?: string }) {
  return member.photo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={member.photo} alt={member.name} className={`${size} rounded-full object-cover border border-gray-200`} />
  ) : (
    <span className={`${size} rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center`}>
      {initials(member.name)}
    </span>
  );
}

/**
 * Add, edit, order and remove committee cards. Every change is saved straight
 * away (and recorded in the club's Activity log); `onChange` receives the
 * server's list after each change.
 */
export default function CommitteeEditor({
  clubId,
  members,
  onChange,
}: {
  clubId: string;
  members: ClubMember[];
  onChange: (members: ClubMember[]) => void;
}) {
  const [notice, setNotice] = useState<{ text: string; error?: boolean } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const run = async (key: string, action: () => Promise<Response>, success?: string) => {
    setBusyId(key);
    setNotice(null);
    try {
      const res = await action();
      if (!res.ok) {
        setNotice({ text: (await readError(res, 'That did not save. Try again.')).message, error: true });
        return false;
      }
      const data = await res.json();
      onChange(Array.isArray(data) ? data : data.members);
      if (success) setNotice({ text: success });
      return true;
    } catch {
      setNotice({ text: 'Could not reach the server. Check your connection.', error: true });
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const move = (index: number, by: -1 | 1) => {
    const next = [...members];
    const [item] = next.splice(index, 1);
    next.splice(index + by, 0, item);
    return run(`move-${item.id}`, () => clubApi.reorderMembers(clubId, next.map((m) => m.id)));
  };

  return (
    <div className="space-y-6">
      <AddMember
        clubId={clubId}
        members={members}
        busy={busyId === 'add'}
        onAdd={(body, label) => run('add', () => clubApi.addMember(clubId, body), `${label} added`)}
      />

      {notice && (
        <p role="status" className={`text-sm ${notice.error ? 'text-red-600' : 'text-emerald-700'}`}>
          {notice.text}
        </p>
      )}

      <div>
        <h3 className="text-sm font-semibold text-gray-700 mb-1">
          Committee ({members.length}
          {members.length >= MAX_MEMBERS ? `, the most allowed` : ''})
        </h3>
        <p className="text-xs text-gray-500 mb-3">Shown on your club page in this order. Use the arrows to move people.</p>
        {members.length === 0 ? (
          <p className="text-sm text-gray-400 bg-gray-50 rounded-xl px-4 py-6 text-center">
            No one yet. Add the people who run the club above.
          </p>
        ) : (
          <ol className="space-y-3">
            {members.map((m, i) => (
              <MemberRow
                key={m.id}
                member={m}
                first={i === 0}
                last={i === members.length - 1}
                busy={busyId !== null && busyId.endsWith(`-${m.id}`)}
                disabled={busyId !== null}
                onUp={() => move(i, -1)}
                onDown={() => move(i, 1)}
                onSave={(body) => run(`edit-${m.id}`, () => clubApi.updateMember(clubId, m.id, body), 'Saved')}
                onPhoto={(file) => run(`photo-${m.id}`, () => clubApi.uploadMemberPhoto(clubId, m.id, file), 'Photo updated')}
                onPhotoError={(text) => setNotice({ text, error: true })}
                onRemovePhoto={() => run(`photo-${m.id}`, () => clubApi.removeMemberPhoto(clubId, m.id), 'Photo removed')}
                onRemove={() => {
                  if (!confirmAction(`Remove ${m.name} from the committee?`)) return;
                  run(`remove-${m.id}`, () => clubApi.removeMember(clubId, m.id), `${m.name} removed`);
                }}
              />
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}

function AddMember({
  clubId,
  members,
  busy,
  onAdd,
}: {
  clubId: string;
  members: ClubMember[];
  busy: boolean;
  onAdd: (body: { role_label: string; name?: string; user_id?: string }, label: string) => Promise<boolean>;
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<User[]>([]);
  const [searching, setSearching] = useState(false);
  const [linked, setLinked] = useState<User | null>(null);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const linkedIds = new Set(members.map((m) => m.user_id).filter(Boolean));
  const full = members.length >= MAX_MEMBERS;

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    timer.current = setTimeout(async () => {
      const res = await clubApi.searchStudents(q).catch(() => null);
      setResults(res?.ok ? await res.json() : []);
      setSearching(false);
    }, 300);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [query, clubId]);

  const pick = (user: User) => {
    setLinked(user);
    setName(user.name);
    setQuery('');
    setResults([]);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!role.trim() || (!linked && !name.trim())) return;
    const ok = await onAdd(
      { role_label: role.trim(), name: name.trim() || undefined, user_id: linked?.id },
      name.trim() || linked?.name || 'Member',
    );
    if (ok) {
      setLinked(null);
      setName('');
      setRole('');
    }
  };

  return (
    <form onSubmit={submit} className="bg-gray-50 border border-gray-200 rounded-2xl p-4 space-y-3">
      <p className="text-sm font-semibold text-gray-800">Add a person</p>
      <p className="text-xs text-gray-500">
        Link a student to use their profile photo, or just type a name (useful for faculty advisors and alumni). Members
        are only shown on your page; they do not get access to the club account.
      </p>

      {linked ? (
        <div className="flex items-center justify-between bg-white border border-emerald-200 rounded-lg px-3 py-2 text-sm">
          <span className="inline-flex items-center gap-2 text-emerald-800">
            <Link2 className="w-4 h-4" /> Linked to {linked.name}
            {linked.roll_number ? ` (${linked.roll_number})` : ''}
          </span>
          <button type="button" onClick={() => setLinked(null)} className="text-gray-400 hover:text-gray-700" aria-label="Unlink student">
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            className={`${field} pl-9`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a student by name, email or roll number (optional)"
            aria-label="Find a student"
          />
          {(results.length > 0 || (query.trim().length >= 2 && !searching)) && (
            <ul className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-56 overflow-y-auto divide-y">
              {results.length === 0 && <li className="px-3 py-2 text-sm text-gray-400">No students found in your university.</li>}
              {results.map((u) => (
                <li key={u.id}>
                  <button
                    type="button"
                    disabled={linkedIds.has(u.id)}
                    onClick={() => pick(u)}
                    className="w-full text-left px-3 py-2 hover:bg-emerald-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span className="block text-sm font-medium text-gray-800">{u.name}</span>
                    <span className="block text-xs text-gray-500">
                      {[u.roll_number, u.email].filter(Boolean).join(' · ')}
                      {linkedIds.has(u.id) ? ' · already on the committee' : ''}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3">
        <input
          className={field}
          value={name}
          maxLength={80}
          onChange={(e) => setName(e.target.value)}
          placeholder={linked ? linked.name : 'Name'}
          aria-label="Name shown on the card"
        />
        <input
          className={field}
          value={role}
          maxLength={40}
          list="committee-role-suggestions"
          onChange={(e) => setRole(e.target.value)}
          placeholder="Role, e.g. Treasurer"
          aria-label="Role"
        />
        <datalist id="committee-role-suggestions">
          {ROLE_SUGGESTIONS.map((r) => (
            <option key={r} value={r} />
          ))}
        </datalist>
        <button
          type="submit"
          disabled={busy || full || !role.trim() || (!linked && !name.trim())}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />} Add
        </button>
      </div>
      {full && <p className="text-xs text-amber-700">A committee can list up to {MAX_MEMBERS} people.</p>}
    </form>
  );
}

function MemberRow({
  member,
  first,
  last,
  busy,
  disabled,
  onUp,
  onDown,
  onSave,
  onPhoto,
  onPhotoError,
  onRemovePhoto,
  onRemove,
}: {
  member: ClubMember;
  first: boolean;
  last: boolean;
  busy: boolean;
  disabled: boolean;
  onUp: () => void;
  onDown: () => void;
  onSave: (body: { name: string; role_label: string }) => Promise<boolean>;
  onPhoto: (file: File) => void;
  onPhotoError: (text: string) => void;
  onRemovePhoto: () => void;
  onRemove: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(member.name);
  const [role, setRole] = useState(member.role_label);
  const fileInput = useRef<HTMLInputElement>(null);

  const startEdit = () => {
    setName(member.name);
    setRole(member.role_label);
    setEditing(true);
  };

  const save = async () => {
    if (!name.trim() || !role.trim()) return;
    if (await onSave({ name: name.trim(), role_label: role.trim() })) setEditing(false);
  };

  const pickPhoto = (file: File | undefined) => {
    if (fileInput.current) fileInput.current.value = '';
    if (!file) return;
    if (file.size > MAX_PHOTO_BYTES) return onPhotoError('Photo must be 2 MB or smaller');
    onPhoto(file);
  };

  const iconButton = 'p-2 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-800 disabled:opacity-30 disabled:hover:bg-transparent';

  return (
    <li className="flex flex-col sm:flex-row sm:items-center gap-3 bg-white border border-gray-200 rounded-xl px-4 py-3">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          disabled={disabled}
          className="relative shrink-0 group"
          aria-label={`Change photo for ${member.name}`}
          title="Change photo"
        >
          <MemberAvatar member={member} />
          <span className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
            {busy ? <Loader2 className="w-5 h-5 text-white animate-spin" /> : <Camera className="w-5 h-5 text-white" />}
          </span>
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => pickPhoto(e.target.files?.[0])}
        />

        {editing ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 flex-1">
            <input className={field} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} aria-label="Name" />
            <input
              className={field}
              value={role}
              maxLength={40}
              list="committee-role-suggestions"
              onChange={(e) => setRole(e.target.value)}
              aria-label="Role"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  save();
                }
              }}
            />
          </div>
        ) : (
          <div className="min-w-0">
            <p className="font-semibold text-gray-800 truncate">{member.name}</p>
            <p className="text-sm text-emerald-700 truncate">{member.role_label}</p>
            <p className="text-xs text-gray-400 truncate">
              {member.user_id
                ? `Student${member.roll_number ? ` · ${member.roll_number}` : ''}${member.photo_url ? '' : member.photo ? ' · using their profile photo' : ''}`
                : 'Not linked to a student account'}
            </p>
          </div>
        )}
      </div>

      <div className="flex items-center gap-1 self-end sm:self-auto">
        {editing ? (
          <>
            <button type="button" onClick={save} disabled={disabled || !name.trim() || !role.trim()} className={iconButton} aria-label="Save">
              <Check className="w-4 h-4 text-emerald-600" />
            </button>
            <button type="button" onClick={() => setEditing(false)} className={iconButton} aria-label="Cancel">
              <X className="w-4 h-4" />
            </button>
          </>
        ) : (
          <>
            <button type="button" onClick={onUp} disabled={first || disabled} className={iconButton} aria-label={`Move ${member.name} up`}>
              <ArrowUp className="w-4 h-4" />
            </button>
            <button type="button" onClick={onDown} disabled={last || disabled} className={iconButton} aria-label={`Move ${member.name} down`}>
              <ArrowDown className="w-4 h-4" />
            </button>
            <button type="button" onClick={startEdit} disabled={disabled} className={iconButton} aria-label={`Edit ${member.name}`}>
              <Pencil className="w-4 h-4" />
            </button>
            {member.photo_url && (
              <button
                type="button"
                onClick={onRemovePhoto}
                disabled={disabled}
                className="px-2 py-1 text-xs text-gray-500 hover:text-gray-800 hover:underline"
              >
                Remove photo
              </button>
            )}
            <button
              type="button"
              onClick={onRemove}
              disabled={disabled}
              className="p-2 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
              aria-label={`Remove ${member.name}`}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </>
        )}
      </div>
    </li>
  );
}
