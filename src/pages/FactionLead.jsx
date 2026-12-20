import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { collection, deleteDoc, doc, onSnapshot, serverTimestamp, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import { ArrowLeft, Check, Circle, Flag, Lock, Save } from 'lucide-react';
import { db } from '../config/firebase';
import { useAuth } from '../hooks/useAuth';
import { useUsers } from '../hooks/useUsers';
import { useRemQuest } from '../hooks/useRemQuest';
import { FACTION_SECTIONS, LEADER_CHECKLIST, PRIVATE_FIELDS, PUBLIC_FIELDS } from '../data/factionSchema';
import { COMMON_FOLK_ID } from '../data/factions';
import ProfilePicture from '../components/ProfilePicture';
import { Ribbon } from '../components/Heraldry';

const toDraft = (field, value) => (field.type === 'list' ? (value || []).join('\n') : value || '');
const fromDraft = (field, value) =>
  field.type === 'list'
    ? value.split('\n').map((v) => v.trim()).filter(Boolean)
    : value.trim();

const inputClass = 'w-full p-2 rounded-lg border border-[var(--color-warm-gray-300)] bg-white text-sm';

// Ending a faction. It keeps its record, so its name lives on in quests and the Chronicle and
// nobody inherits its members by founding another of the same name; its people return to the Common Folk.
const Dissolve = ({ faction, user, isQuestmaster }) => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [lastWords, setLastWords] = useState('');
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);

  const dissolve = async () => {
    setBusy(true);
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'factions', faction.id), {
        dissolved: true,
        dissolvedAt: serverTimestamp(),
        dissolvedBy: user.uid,
        // Only Questmasters may touch an election; an open one simply ends with the faction
        ...(isQuestmaster && faction.electionStatus === 'open' ? { electionStatus: 'closed' } : {}),
      });
      if (isQuestmaster && faction.electionStatus === 'open') {
        batch.set(doc(db, 'elections', faction.id), { status: 'closed', updatedAt: serverTimestamp() }, { merge: true });
      }
      const words = lastWords.trim();
      batch.set(doc(collection(db, 'posts')), {
        authorId: user.uid,
        title: `🏳️ ${faction.name} has dissolved`,
        content: `${faction.name} is no more. Its people return to the Common Folk.${words ? `\n\nIts last words: “${words}”` : ''}`,
        media: [],
        mapLocation: null,
        isActivity: false,
        scheduledAt: null,
        attendees: [],
        postType: 'chronicle',
        createdAt: serverTimestamp(),
        published: true,
      });
      await batch.commit();
      navigate('/factions');
    } catch (error) {
      console.error('Error dissolving faction:', error);
      alert(`The faction was not dissolved: ${error.message}`);
      setBusy(false);
    }
  };

  return (
    <section className="rounded-sm p-4 space-y-3 border border-black/60 bg-black/45 shadow-[inset_0_0_30px_rgba(0,0,0,0.6)] text-[var(--color-sand-light)]">
      <h2 className="font-heading text-xl flex items-center gap-2">
        <Flag size={20} className="text-[var(--color-sunset-orange)]" /> Dissolve the faction
      </h2>
      <p className="text-sm opacity-85">
        {faction.name} disappears from the factions, its members return to the Common Folk, and the Chronicle records its end.
        {isQuestmaster ? ' A Questmaster can restore it later.' : ' Only a Questmaster can bring it back.'}
      </p>
      {!open ? (
        <button onClick={() => setOpen(true)} className="iron-madder iron py-2 rounded-md font-medium">
          Dissolve {faction.name}
        </button>
      ) : (
        <div className="space-y-2">
          <label className="block">
            <span className="text-sm">Last words for the Chronicle (optional)</span>
            <textarea
              value={lastWords}
              onChange={(e) => setLastWords(e.target.value)}
              rows={2}
              maxLength={500}
              className="w-full p-2 rounded-lg bg-[var(--color-stone)] border border-[var(--color-stone-light)] text-sm"
            />
          </label>
          <label className="block">
            <span className="text-sm">Type the faction's name to confirm</span>
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={faction.name}
              className="w-full p-2 rounded-lg bg-[var(--color-stone)] border border-[var(--color-stone-light)] text-sm"
            />
          </label>
          <div className="flex gap-2">
            <button
              onClick={dissolve}
              disabled={busy || typed.trim().toLowerCase() !== faction.name.trim().toLowerCase()}
              className="iron-madder iron py-2 rounded-md font-bold disabled:opacity-50"
            >
              {busy ? 'Dissolving…' : 'Dissolve it'}
            </button>
            <button onClick={() => setOpen(false)} disabled={busy} className="px-4 py-2 rounded-md text-sm underline">
              Keep it
            </button>
          </div>
        </div>
      )}
    </section>
  );
};

// The leader dashboard: the guide's checklist, everything about the faction, and its members.
const FactionLead = () => {
  const { factionId } = useParams();
  const { user } = useAuth();
  const { users } = useUsers();
  const { getFaction, factionsLoading, isQuestmaster, effectiveFactionId, isBanned, isCitizen } = useRemQuest();
  const faction = getFaction(factionId);

  const [secrets, setSecrets] = useState({});
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState(null);

  const canLead = !!user && !!faction && (faction.leaderId === user.uid || isQuestmaster);

  useEffect(() => {
    if (!canLead) return;
    return onSnapshot(
      doc(db, 'factionSecrets', factionId),
      (snap) => setSecrets(snap.exists() ? snap.data() : {}),
      (error) => console.error('Error loading faction secrets:', error),
    );
  }, [canLead, factionId]);

  // Build the editable draft once both the faction and its secrets have loaded
  useEffect(() => {
    if (!faction || draft) return;
    const d = {
      name: faction.name || '',
      emoji: faction.emoji || '',
      color: faction.color || '#5c3d2e',
      description: faction.description || '',
    };
    PUBLIC_FIELDS.forEach((f) => (d[f.key] = toDraft(f, faction[f.key])));
    PRIVATE_FIELDS.forEach((f) => (d[f.key] = toDraft(f, secrets[f.key])));
    setDraft(d);
  }, [faction, draft, secrets]);

  useEffect(() => {
    if (!draft) return;
    setDraft((d) => {
      const next = { ...d };
      PRIVATE_FIELDS.forEach((f) => {
        if (!next[f.key]) next[f.key] = toDraft(f, secrets[f.key]);
      });
      return next;
    });
    // Only when the secrets arrive, not on every keystroke
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secrets]);

  if (factionsLoading || (faction && !draft)) {
    return <div className="p-6 text-[var(--color-text-light)]">Loading…</div>;
  }
  if (faction?.dissolved) {
    return (
      <div className="max-w-2xl mx-auto p-6 space-y-3">
        <p className="text-[var(--color-text-secondary)]">{faction.name} has dissolved. There is nothing left to lead.</p>
        <Link to={`/factions/${factionId}`} className="underline text-[var(--color-clay)]">Back</Link>
      </div>
    );
  }
  if (!faction || !canLead) {
    return (
      <div className="max-w-2xl mx-auto p-6 space-y-3">
        <p className="text-[var(--color-text-secondary)]">Only the faction's leader and the Questmasters may enter here.</p>
        <Link to={`/factions/${factionId}`} className="underline text-[var(--color-clay)]">Back</Link>
      </div>
    );
  }

  const set = (key) => (e) => setDraft((d) => ({ ...d, [key]: e.target.value }));

  const save = async () => {
    setSaving(true);
    try {
      const publicData = {
        emoji: draft.emoji.trim(),
        color: draft.color,
        description: draft.description.trim(),
        updatedAt: serverTimestamp(),
      };
      // The main factions keep the names the guide gave them
      if (!faction.isMain || isQuestmaster) publicData.name = draft.name.trim() || faction.name;
      PUBLIC_FIELDS.forEach((f) => (publicData[f.key] = fromDraft(f, draft[f.key])));

      const privateData = { updatedAt: serverTimestamp() };
      PRIVATE_FIELDS.forEach((f) => (privateData[f.key] = fromDraft(f, draft[f.key])));

      await Promise.all([
        updateDoc(doc(db, 'factions', faction.id), publicData),
        setDoc(doc(db, 'factionSecrets', faction.id), privateData, { merge: true }),
      ]);
      setSavedAt(new Date());
    } catch (error) {
      console.error('Error saving faction:', error);
      alert(`That didn't save: ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  // Checklist reflects what is saved, plus unsaved edits, so leaders see progress as they type
  const preview = { ...faction };
  const previewPrivate = {};
  PUBLIC_FIELDS.forEach((f) => (preview[f.key] = fromDraft(f, draft[f.key])));
  PRIVATE_FIELDS.forEach((f) => (previewPrivate[f.key] = fromDraft(f, draft[f.key])));
  const doneCount = LEADER_CHECKLIST.filter((c) => c.done(preview, previewPrivate)).length;

  const members = Object.entries(users)
    .filter(([uid, u]) => u.factionId === faction.id || effectiveFactionId(uid, u.factionId) === faction.id)
    .map(([uid, u]) => ({ uid, ...u }));

  const markRef = (kind, uid) => doc(db, 'factions', faction.id, kind, uid);
  const toggleMark = async (kind, uid, on) => {
    try {
      if (on) {
        await setDoc(markRef(kind, uid), { by: user.uid, at: serverTimestamp() });
      } else {
        await deleteDoc(markRef(kind, uid));
      }
    } catch (error) {
      console.error(`Error updating ${kind}:`, error);
      alert(`That didn't work: ${error.message}`);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
      <Link to={`/factions/${faction.id}`} className="hit inline-flex items-center gap-1 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
        <ArrowLeft size={16} /> {faction.name}
      </Link>

      <div>
        <Ribbon className="mb-3">Leader Dashboard</Ribbon>
        <p className="text-[var(--color-text-secondary)] text-lg text-center">
          Your faction should feel like its own little world. Your job is to give people reasons to visit, trade, help,
          explore, scheme, and interact with other factions.
        </p>
      </div>

      {/* Checklist */}
      <section className="vellum border-2 border-[var(--color-leather)] rounded-lg p-4">
        <div className="flex items-baseline justify-between mb-3">
          <h2 className="font-heading text-xl text-[var(--color-text-primary)]">Before RemFest</h2>
          <span className="text-sm font-bold text-[var(--color-text-secondary)]">
            {doneCount}/{LEADER_CHECKLIST.length}
          </span>
        </div>
        <div className="h-2 bg-[var(--color-warm-gray-200)] rounded-full mb-3 overflow-hidden">
          <div
            className="h-full bg-[var(--color-grass)] transition-all"
            style={{ width: `${(doneCount / LEADER_CHECKLIST.length) * 100}%` }}
          />
        </div>
        <ul className="grid sm:grid-cols-2 gap-x-4 gap-y-1">
          {LEADER_CHECKLIST.map((item) => {
            const done = item.done(preview, previewPrivate);
            return (
              <li key={item.label} className={`flex items-center gap-2 text-sm ${done ? 'text-[var(--color-grass-dark)]' : 'text-[var(--color-text-secondary)]'}`}>
                {done ? <Check size={16} /> : <Circle size={16} className="opacity-40" />}
                <span>{item.label}</span>
                {item.progress && <span className="text-xs text-[var(--color-text-light)]">({item.progress(preview, previewPrivate)})</span>}
              </li>
            );
          })}
        </ul>
        <p className="text-xs italic text-[var(--color-text-light)] mt-3">
          Most important rule: your faction cannot have everything it needs.
        </p>
      </section>

      {/* Basics */}
      <section className="vellum border border-[var(--color-warm-gray-300)] rounded-lg p-4 space-y-3">
        <h2 className="font-heading text-xl text-[var(--color-text-primary)]">The Faction</h2>
        <div className="grid grid-cols-[4rem_1fr_3.5rem] gap-2">
          <input value={draft.emoji} onChange={set('emoji')} className={`${inputClass} text-center text-xl`} maxLength={4} aria-label="Emoji" />
          <input
            value={draft.name}
            onChange={set('name')}
            disabled={faction.isMain && !isQuestmaster}
            className={`${inputClass} disabled:opacity-70`}
            aria-label="Name"
          />
          <input type="color" value={draft.color} onChange={set('color')} className="w-full h-full rounded-lg border border-[var(--color-warm-gray-300)]" aria-label="Color" />
        </div>
        <textarea value={draft.description} onChange={set('description')} rows={3} className={inputClass} aria-label="Description" />
      </section>

      {FACTION_SECTIONS.map((section) => (
        <section key={section.id} className="vellum border border-[var(--color-warm-gray-300)] rounded-lg p-4 space-y-3">
          <div>
            <h2 className="font-heading text-xl text-[var(--color-text-primary)] flex items-center gap-2">
              {section.title}
              {(section.private || section.fields.every((f) => f.private)) && (
                <span className="flex items-center gap-1 text-xs font-sans font-medium text-[var(--color-text-light)]">
                  <Lock size={12} /> Only you and the Questmasters see this
                </span>
              )}
            </h2>
            <p className="text-sm italic text-[var(--color-text-light)]">{section.blurb}</p>
          </div>
          {section.fields.map((field) => (
            <label key={field.key} className="block">
              <span className="text-sm font-medium text-[var(--color-text-primary)]">
                {field.label}
                {field.type === 'list' && <span className="font-normal text-[var(--color-text-light)]"> (one per line)</span>}
              </span>
              {field.type === 'text' ? (
                <input value={draft[field.key]} onChange={set(field.key)} placeholder={field.hint} className={inputClass} />
              ) : (
                <textarea
                  value={draft[field.key]}
                  onChange={set(field.key)}
                  placeholder={field.hint}
                  rows={field.type === 'list' ? 4 : 3}
                  className={inputClass}
                />
              )}
            </label>
          ))}
        </section>
      ))}

      {/* Members */}
      <section className="vellum border border-[var(--color-warm-gray-300)] rounded-lg p-4 space-y-3">
        <h2 className="font-heading text-xl text-[var(--color-text-primary)]">Members</h2>
        <p className="text-sm italic text-[var(--color-text-light)]">
          Grant citizenship to those who have earned it. Excommunicate those who must go: they return to the Common Folk and cannot rejoin unless pardoned.
        </p>
        {members.length === 0 ? (
          <p className="text-sm italic text-[var(--color-text-light)]">No members yet.</p>
        ) : (
          <ul className="divide-y divide-[var(--color-warm-gray-300)]">
            {members.map((m) => {
              const banned = isBanned(faction.id, m.uid);
              const citizen = isCitizen(faction.id, m.uid);
              const isTheLeader = m.uid === faction.leaderId;
              return (
                <li key={m.uid} className="flex items-center gap-3 py-2">
                  <ProfilePicture src={m.photoURL} alt={m.displayName} size="sm" />
                  <span className={`flex-1 text-sm ${banned ? 'line-through text-[var(--color-text-light)]' : ''}`}>
                    {m.displayName} {isTheLeader && '👑'} {citizen && !isTheLeader && '📜'}
                  </span>
                  {!isTheLeader && !banned && (
                    <button onClick={() => toggleMark('citizens', m.uid, !citizen)} className="text-xs px-2 py-1 rounded bg-white border border-[var(--color-warm-gray-300)]">
                      {citizen ? 'Revoke citizenship' : 'Grant citizenship'}
                    </button>
                  )}
                  {!isTheLeader && faction.id !== COMMON_FOLK_ID && (
                    banned ? (
                      <button onClick={() => toggleMark('banned', m.uid, false)} className="text-xs px-2 py-1 rounded bg-white border border-[var(--color-warm-gray-300)]">
                        Pardon
                      </button>
                    ) : (
                      <button
                        onClick={() => confirm(`Excommunicate ${m.displayName} from ${faction.name}?`) && toggleMark('banned', m.uid, true)}
                        className="text-xs px-2 py-1 rounded bg-[var(--color-sunset-red)] text-white"
                      >
                        Excommunicate
                      </button>
                    )
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {faction.id !== COMMON_FOLK_ID && (isQuestmaster || !faction.isMain) && <Dissolve faction={faction} user={user} isQuestmaster={isQuestmaster} />}

      {/* Sticky save bar */}
      <div className="sticky bottom-3 z-20 pointer-events-none">
        <div className="max-w-2xl mx-auto px-4 flex justify-end items-center gap-3">
          {savedAt && (
            <span className="pointer-events-auto text-xs bg-white/90 px-2 py-1 rounded text-[var(--color-text-secondary)]">
              Saved {savedAt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
            </span>
          )}
          <button
            onClick={save}
            disabled={saving}
            className="pointer-events-auto flex items-center gap-2 bg-[var(--color-grass)] hover:bg-[var(--color-grass-dark)] text-white font-bold px-5 py-3 rounded-full shadow-lg disabled:opacity-60"
          >
            <Save size={18} /> {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default FactionLead;
