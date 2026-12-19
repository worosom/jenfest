import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, deleteDoc, doc, onSnapshot, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore';
import { Crown, Flame, Shield, Users } from 'lucide-react';
import { auth, db } from '../config/firebase';
import { useAuth } from '../hooks/useAuth';
import { useUsers } from '../hooks/useUsers';
import { useRemQuest } from '../hooks/useRemQuest';
import { MAIN_FACTIONS } from '../data/factions';
import ProfilePicture from '../components/ProfilePicture';
import { Ribbon } from '../components/Heraldry';

const card = 'vellum rounded-sm shadow-[0_6px_14px_-4px_rgba(0,0,0,0.7)] p-5 space-y-3';
const h2 = 'font-display text-xl text-[var(--color-text-primary)] flex items-center gap-2';
const button = 'iron py-2 rounded-md font-medium disabled:opacity-50';

const BURNING_CHRONICLE = `At midnight, the Crab gathered everyone present.

All currency was burned.

In that fire, someting ancient shifted. A rift opened—not forward, but backward. From that night on, it was said that each step into tomorrow carried the Folk further into yesterday, toward a simpler RemFest—where language mattered, where presence outweighed profit, and where the truest currency was who you chose to be.`;

const QuestmasterHall = () => {
  const { user } = useAuth();
  const { users, getUserById } = useUsers();
  const { isQuestmaster, factions, factionList, dissolvedList, world, jenbucksBurned } = useRemQuest();
  const [roles, setRoles] = useState([]);
  const [appointee, setAppointee] = useState('');
  const [burnWord, setBurnWord] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(
    () =>
      onSnapshot(collection(db, 'roles'), (snap) =>
        setRoles(snap.docs.map((d) => ({ uid: d.id, ...d.data() })).filter((r) => r.questmaster)),
      ),
    [],
  );

  const run = async (fn, success) => {
    setBusy(true);
    setMessage(null);
    try {
      await fn();
      if (success) setMessage({ ok: true, text: success });
    } catch (error) {
      console.error(error);
      setMessage({ ok: false, text: error.message });
    } finally {
      setBusy(false);
    }
  };

  // The first Questmaster is set by a server function that checks the account's email
  const claimSeat = () =>
    run(async () => {
      const idToken = await auth.currentUser?.getIdToken();
      if (!idToken) throw new Error('You must be signed in.');
      const response = await fetch('/.netlify/functions/claimQuestmaster', {
        method: 'POST',
        headers: { Authorization: `Bearer ${idToken}` },
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'The seat could not be claimed.');
    }, 'You are a Questmaster.');

  if (!user) {
    return <div className="p-6 text-[var(--color-text-secondary)]">Sign in to enter the Questmaster Hall.</div>;
  }

  if (!isQuestmaster) {
    return (
      <div className="stone min-h-full">
      <div className="max-w-xl mx-auto px-4 py-10 space-y-4 text-center">
        <Crown size={40} className="mx-auto text-[var(--color-sunset-orange)]" />
        <Ribbon>The Questmaster Hall</Ribbon>
        <p className="text-[var(--color-text-secondary)]">Only Questmasters may pass. Questmasters are appointed by other Questmasters.</p>
        {roles.length === 0 && (
          <button onClick={claimSeat} disabled={busy} className={`${button} iron`}>
            Claim the first seat
          </button>
        )}
        {message && <p className={message.ok ? 'text-[var(--color-grass-light)]' : 'text-[var(--color-sunset-pink)]'}>{message.text}</p>}
      </div>
      </div>
    );
  }

  const appoint = () =>
    run(
      () => setDoc(doc(db, 'roles', appointee), { questmaster: true, appointedBy: user.uid, appointedAt: serverTimestamp() }, { merge: true }),
      `${getUserById(appointee)?.displayName || 'They'} now serve as Questmaster.`,
    ).then(() => setAppointee(''));

  const revoke = (uid) => {
    const name = uid === user.uid ? 'yourself' : getUserById(uid)?.displayName || 'this Questmaster';
    if (!confirm(`Remove ${name} from the Questmasters?`)) return;
    run(() => deleteDoc(doc(db, 'roles', uid)));
  };

  const missingFactions = MAIN_FACTIONS.filter((f) => !factions[f.id]);
  const seedFactions = () =>
    run(async () => {
      const batch = writeBatch(db);
      missingFactions.forEach(({ id, ...data }) => {
        batch.set(doc(db, 'factions', id), {
          ...data,
          isMain: true,
          leaderId: null,
          createdBy: user.uid,
          createdAt: serverTimestamp(),
        });
      });
      await batch.commit();
    }, `${missingFactions.length} factions have gathered.`);

  const burn = () =>
    run(async () => {
      const batch = writeBatch(db);
      batch.set(doc(db, 'world', 'state'), { jenbucksBurned: true, burnedAt: serverTimestamp(), burnedBy: user.uid }, { merge: true });
      batch.set(doc(collection(db, 'posts')), {
        authorId: user.uid,
        title: '🔥 The Burning',
        content: BURNING_CHRONICLE,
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
      setBurnWord('');
    }, 'It is done.');

  const otherUsers = Object.entries(users)
    .filter(([uid]) => !roles.some((r) => r.uid === uid))
    .sort(([, a], [, b]) => (a.displayName || '').localeCompare(b.displayName || ''));

  return (
    <div className="stone min-h-full">
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
      <div className="text-center">
        <Ribbon className="mb-3">The Questmaster Hall</Ribbon>
        <p className="text-[var(--color-text-secondary)] text-lg">Faction leaders help make RemQuest move. You keep it moving.</p>
      </div>

      {message && (
        <div className={`p-3 rounded-lg text-sm ${message.ok ? 'bg-green-50 text-green-800 border border-green-200' : 'bg-red-50 text-red-800 border border-red-200'}`}>
          {message.text}
        </div>
      )}

      {/* Questmasters */}
      <section className={card}>
        <h2 className={h2}><Users size={20} /> Questmasters</h2>
        <ul className="space-y-2">
          {roles.map((r) => {
            const person = getUserById(r.uid);
            return (
              <li key={r.uid} className="flex items-center gap-3">
                <ProfilePicture src={person?.photoURL} alt={person?.displayName} size="sm" />
                <span className="flex-1 text-sm">{person?.displayName || r.uid}{r.uid === user.uid && ' (you)'}</span>
                <button onClick={() => revoke(r.uid)} disabled={busy} className="text-xs text-[var(--color-sunset-red)] underline">
                  Remove
                </button>
              </li>
            );
          })}
        </ul>
        <div className="flex gap-2">
          <select value={appointee} onChange={(e) => setAppointee(e.target.value)} className="flex-1 p-2 rounded-lg border border-[var(--color-warm-gray-300)] bg-white text-sm">
            <option value="">Choose someone to appoint…</option>
            {otherUsers.map(([uid, u]) => (
              <option key={uid} value={uid}>{u.displayName}</option>
            ))}
          </select>
          <button onClick={appoint} disabled={busy || !appointee} className={`${button} bg-[var(--color-leather)] hover:bg-[var(--color-leather-dark)]`}>
            Appoint
          </button>
        </div>
      </section>

      {/* Factions & elections */}
      <section className={card}>
        <h2 className={h2}><Shield size={20} /> Factions & Elections</h2>
        {missingFactions.length > 0 && (
          <div className="flex items-center justify-between gap-3 bg-white rounded-lg p-3 border border-[var(--color-warm-gray-300)]">
            <span className="text-sm text-[var(--color-text-secondary)]">
              {missingFactions.length} of the {MAIN_FACTIONS.length} main factions have not been created yet.
            </span>
            <button onClick={seedFactions} disabled={busy} className={`${button} iron flex-shrink-0`}>
              Gather them
            </button>
          </div>
        )}
        <ul className="divide-y divide-[var(--color-warm-gray-300)]">
          {factionList.map((f) => {
            const leader = f.leaderId ? getUserById(f.leaderId) : null;
            return (
              <li key={f.id} className="py-2 flex items-center gap-3 text-sm">
                <span className="text-lg">{f.emoji}</span>
                <Link to={`/factions/${f.id}`} className="flex-1 hover:underline">{f.name}</Link>
                <span className="text-[var(--color-text-light)]">{leader ? `👑 ${leader.displayName}` : 'no leader'}</span>
                <span className="text-xs w-20 text-right font-medium text-[var(--color-text-secondary)]">
                  {f.electionStatus === 'open' ? 'voting' : f.electionStatus === 'closed' ? 'deliberating' : f.electionStatus === 'decided' ? 'decided' : '—'}
                </span>
              </li>
            );
          })}
        </ul>
        {dissolvedList.length > 0 && (
          <p className="text-sm text-[var(--color-text-secondary)]">
            Dissolved:{' '}
            {dissolvedList.map((f, i) => (
              <span key={f.id}>
                {i > 0 && ', '}
                <Link to={`/factions/${f.id}`} className="underline">{f.emoji} {f.name}</Link>
              </span>
            ))}
            . Restore one from its page.
          </p>
        )}
        <p className="text-xs text-[var(--color-text-light)]">Call, close and decide elections from each faction's page. Dissolve one from its leader dashboard.</p>
      </section>

      {/* The Burning */}
      <section className="rounded-sm p-5 space-y-3 border border-black/60 bg-black/45 shadow-[inset_0_0_30px_rgba(0,0,0,0.6)] text-[var(--color-sand-light)]">
        <h2 className="font-display text-xl flex items-center gap-2"><Flame size={20} className="text-[var(--color-sunset-orange)]" /> The Burning</h2>
        {jenbucksBurned ? (
          <p className="text-sm opacity-80">
            The JENbucks were burned{world.burnedAt ? ` on ${world.burnedAt.toDate().toLocaleString()}` : ''}
            {world.burnedBy ? ` by ${getUserById(world.burnedBy)?.displayName || 'a Questmaster'}` : ''}. They exist now only in memory.
          </p>
        ) : (
          <>
            <p className="text-sm opacity-80">
              Burn every JENbuck, everywhere, at once. Everyone with RemQuest open watches it happen; everyone else sees it the next time they arrive.
              Balances and reactions disappear for good, and the Chronicle records the night. This cannot be undone.
            </p>
            <div className="flex gap-2">
              <input
                value={burnWord}
                onChange={(e) => setBurnWord(e.target.value)}
                placeholder='Type "BURN"'
                className="flex-1 p-2 rounded-lg bg-[var(--color-stone)] border border-[var(--color-stone-light)] text-sm"
              />
              <button onClick={burn} disabled={busy || burnWord !== 'BURN'} className={`${button} iron-madder`}>
                Burn it all
              </button>
            </div>
          </>
        )}
      </section>
    </div>
    </div>
  );
};

export default QuestmasterHall;
