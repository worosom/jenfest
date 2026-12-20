import { useState } from 'react';
import { Link } from 'react-router-dom';
import { addDoc, collection, deleteDoc, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { formatDistanceToNow } from 'date-fns';
import { Camera, Check, Loader2, Undo2, X } from 'lucide-react';
import { db, storage } from '../config/firebase';
import { useAuth } from '../hooks/useAuth';
import { useUsers } from '../hooks/useUsers';
import { useRemQuest } from '../hooks/useRemQuest';
import { useQuests } from '../hooks/useQuests';
import { Ribbon, WaxSeal } from '../components/Heraldry';
import ProfilePicture from '../components/ProfilePicture';
import QuestRank from '../components/QuestRank';

const card = 'vellum rounded-sm p-4 shadow-[0_6px_14px_-4px_rgba(0,0,0,0.6)]';
const h2 = 'font-heading text-xl leading-tight text-[var(--color-text-primary)]';
const lede = 'text-sm text-[var(--color-text-secondary)] mt-1';
const meta = 'text-sm text-[var(--color-text-light)]';
const inputClass = 'w-full p-2 rounded-lg border border-[var(--color-warm-gray-300)] bg-white text-base';
const QUESTMASTERS = '-'; // the giver option for anyone who is not a faction

const ago = (t) => (t?.toDate ? formatDistanceToNow(t.toDate(), { addSuffix: true }) : 'just now');

// Photos are shrunk on the phone before they are sent: proof, not a print
const shrink = (file, max = 1280) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('That photo could not be read.'))), 'image/jpeg', 0.82);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('That photo could not be read.'));
    };
    img.src = url;
  });

// Who a quest is waiting on, in words
const FactionName = ({ faction }) => (
  <span className="whitespace-nowrap">
    {faction.emoji} {faction.name}
  </span>
);

// The seal a confirmed quest is pressed with: the giving faction's colour and emblem,
// or the Questmasters' key
const QuestSeal = ({ faction, size }) => (
  <span className="pressed inline-flex flex-shrink-0">
    <WaxSeal
      color={faction?.color || '#9b2d20'}
      emblem={faction?.emoji || '🗝️'}
      size={size}
      title={`Confirmed for ${faction ? faction.name : 'the Questmasters'}`}
    />
  </span>
);

const useGiver = () => {
  const { getFaction } = useRemQuest();
  const { getUserById } = useUsers();
  return (quest) => {
    const faction = quest.giverFactionId ? getFaction(quest.giverFactionId) : null;
    const leader = faction?.leaderId ? getUserById(faction.leaderId) : null;
    return {
      faction,
      name: faction ? faction.name : 'the Questmasters',
      waitingOn: faction ? (leader ? `${leader.displayName} of ${faction.name}` : `the Questmasters (${faction.name} have no leader yet)`) : 'the Questmasters',
    };
  };
};

const SubmitQuest = ({ user }) => {
  const { factionList } = useRemQuest();
  const giverOf = useGiver();
  const [title, setTitle] = useState('');
  const [giver, setGiver] = useState(''); // a faction id, QUESTMASTERS, or '' before choosing
  const [story, setStory] = useState('');
  const [photo, setPhoto] = useState(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(null);
  const [error, setError] = useState(null);

  const giverFactionId = giver === QUESTMASTERS ? null : giver;
  const chosen = giver ? giverOf({ giverFactionId }) : null;

  const submit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !giver) return;
    setSending(true);
    setError(null);
    try {
      let photoURL = null;
      if (photo) {
        const blob = await shrink(photo);
        const fileRef = ref(storage, `posts/${user.uid}/quests/${Date.now()}.jpg`);
        await uploadBytes(fileRef, blob, { contentType: 'image/jpeg' });
        photoURL = await getDownloadURL(fileRef);
      }
      await addDoc(collection(db, 'quests'), {
        userId: user.uid,
        title: title.trim(),
        story: story.trim(),
        giverFactionId,
        photoURL,
        status: 'pending',
        createdAt: serverTimestamp(),
      });
      setSent(chosen.waitingOn);
      setTitle('');
      setStory('');
      setPhoto(null);
      setGiver('');
    } catch (err) {
      console.error('Error submitting quest:', err);
      setError(`That quest was not sent: ${err.message}`);
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={submit} className={`${card} space-y-3`}>
      <div>
        <h2 className={h2}>Submit a quest</h2>
        <p className={lede}>
          Tell whoever gave you the quest that it is done. It counts toward your rank once they confirm it.
        </p>
      </div>
      <label className="block">
        <span className="text-sm font-medium">What was the quest?</span>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={200}
          required
          placeholder="Bring us firewood."
          className={inputClass}
        />
      </label>
      <label className="block">
        <span className="text-sm font-medium">Who gave it to you?</span>
        <select
          value={giver}
          onChange={(e) => setGiver(e.target.value)}
          required
          className={inputClass}
        >
          <option value="">Choose…</option>
          {factionList.map((f) => (
            <option key={f.id} value={f.id}>
              {f.emoji} {f.name}
            </option>
          ))}
          <option value={QUESTMASTERS}>A Questmaster, another player, or a strange encounter</option>
        </select>
        {chosen && <span className={`block mt-1 ${meta}`}>Confirmed by {chosen.waitingOn}.</span>}
      </label>
      <label className="block">
        <span className="text-sm font-medium">
          How did you see it through? <span className="font-normal text-[var(--color-text-light)]">(optional)</span>
        </span>
        <textarea
          value={story}
          onChange={(e) => setStory(e.target.value)}
          maxLength={2000}
          rows={3}
          placeholder="How you complete them is often up to you."
          className={inputClass}
        />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <label className="hit inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-clay)] cursor-pointer">
          <Camera size={18} />
          {photo ? 'Change photo' : 'Add a photo as proof'}
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => setPhoto(e.target.files?.[0] || null)} />
        </label>
        {photo && (
          <span className="inline-flex items-center gap-1 text-sm text-[var(--color-text-secondary)] min-w-0">
            <span className="truncate max-w-[12rem]">{photo.name}</span>
            <button type="button" onClick={() => setPhoto(null)} aria-label="Remove photo" className="hit p-0.5">
              <X size={14} />
            </button>
          </span>
        )}
      </div>
      {error && <p className="text-sm text-[var(--color-sunset-red)]">{error}</p>}
      {sent && !error && <p className="text-sm text-[var(--color-grass-dark)]">Sent. It counts once it is confirmed by {sent}.</p>}
      <button
        type="submit"
        disabled={sending || !title.trim() || !giver}
        className="iron w-full py-2.5 rounded-md font-bold disabled:opacity-50 flex items-center justify-center gap-2"
      >
        {sending && <Loader2 size={18} className="animate-spin" />}
        {sending ? 'Submitting…' : 'Submit quest'}
      </button>
    </form>
  );
};

const QuestPhoto = ({ url }) =>
  url ? (
    <a href={url} target="_blank" rel="noopener noreferrer" className="block mt-2">
      <img src={url} alt="Proof of the quest" loading="lazy" className="rounded-md max-h-64 w-auto border border-black/20" />
    </a>
  ) : null;

const Person = ({ uid }) => {
  const { getUserById } = useUsers();
  const person = getUserById(uid);
  return (
    <Link to={`/user/${uid}`} className="inline-flex items-center gap-2 font-bold hover:underline min-w-0">
      <ProfilePicture src={person?.photoURL} alt={person?.displayName} size="sm" />
      <span className="truncate">{person?.displayName || 'Someone'}</span>
    </Link>
  );
};

// One quest waiting on you: confirm it, perhaps with a title, or send it back
const ToConfirm = ({ quest, user }) => {
  const giverOf = useGiver();
  const { faction } = giverOf(quest);
  const [honour, setHonour] = useState('');
  const [busy, setBusy] = useState(false);

  const decide = async (status) => {
    setBusy(true);
    try {
      await updateDoc(doc(db, 'quests', quest.id), {
        status,
        decidedBy: user.uid,
        decidedAt: serverTimestamp(),
        ...(status === 'confirmed' && honour.trim() ? { honour: honour.trim() } : {}),
      });
    } catch (err) {
      console.error('Error deciding quest:', err);
      alert(`That did not go through: ${err.message}`);
      setBusy(false);
    }
  };

  return (
    <li className="py-4 first:pt-3 last:pb-0 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <Person uid={quest.userId} />
        <span className={`${meta} flex-shrink-0`}>{ago(quest.createdAt)}</span>
      </div>
      <div>
        <p className="font-bold text-lg leading-snug">{quest.title}</p>
        <p className={meta}>Given by {faction ? <FactionName faction={faction} /> : 'a Questmaster, a player, or a strange encounter'}</p>
        {quest.story && <p className="mt-1.5 whitespace-pre-line">{quest.story}</p>}
        <QuestPhoto url={quest.photoURL} />
      </div>
      <label className="block">
        <span className="text-sm font-medium">
          Grant a title <span className="font-normal text-[var(--color-text-light)]">(optional)</span>
        </span>
        <input
          value={honour}
          onChange={(e) => setHonour(e.target.value)}
          maxLength={80}
          placeholder={faction ? `Friend of ${faction.name}` : 'Friend of the Questmasters'}
          className={inputClass}
        />
      </label>
      <div className="flex gap-2">
        <button onClick={() => decide('confirmed')} disabled={busy} className="iron flex-1 py-2 rounded-md font-bold flex items-center justify-center gap-1.5 disabled:opacity-50">
          <Check size={18} /> Confirm
        </button>
        <button
          onClick={() => decide('declined')}
          disabled={busy}
          className="flex-1 py-2 rounded-md font-medium border border-[var(--color-warm-gray-300)] bg-white/60 flex items-center justify-center gap-1.5 disabled:opacity-50"
        >
          <Undo2 size={18} /> Send back
        </button>
      </div>
    </li>
  );
};

const MyQuest = ({ quest }) => {
  const giverOf = useGiver();
  const { getUserById } = useUsers();
  const { waitingOn, name, faction } = giverOf(quest);
  const decider = quest.decidedBy ? getUserById(quest.decidedBy)?.displayName || 'a Questmaster' : null;

  const withdraw = async () => {
    if (!confirm(quest.status === 'pending' ? 'Withdraw this quest?' : 'Remove this quest from your list?')) return;
    try {
      await deleteDoc(doc(db, 'quests', quest.id));
    } catch (err) {
      alert(`That did not go through: ${err.message}`);
    }
  };

  return (
    <li className="py-3 first:pt-2 last:pb-0 flex gap-3">
      {quest.status === 'confirmed' ? (
        <QuestSeal faction={faction} size={40} />
      ) : (
        <span className="badge-seal badge-seal-md badge-seal-empty" aria-hidden="true">
          {quest.status === 'pending' ? '⏳' : '↩'}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="font-bold leading-snug">{quest.title}</p>
        <p className="text-sm text-[var(--color-text-secondary)] mt-0.5">
          {quest.status === 'pending' && <>Waiting for {waitingOn} to confirm.</>}
          {quest.status === 'confirmed' && <>Confirmed by {decider} for {name}, {ago(quest.decidedAt)}.</>}
          {quest.status === 'declined' && <>Sent back by {decider}. Talk to them, then submit it again.</>}
        </p>
        {quest.honour && (
          <p className="text-sm mt-0.5">
            Title granted: <span className="italic font-medium">{quest.honour}</span>
          </p>
        )}
        {quest.status !== 'confirmed' && (
          <button onClick={withdraw} className="hit text-sm underline text-[var(--color-text-light)] mt-1">
            {quest.status === 'pending' ? 'Withdraw' : 'Remove'}
          </button>
        )}
      </div>
    </li>
  );
};

const Quests = ({ onSignIn }) => {
  const { user } = useAuth();
  const { isQuestmaster } = useRemQuest();
  const { loading, mine, toConfirm, recent } = useQuests();
  const giverOf = useGiver();

  const strike = async (quest) => {
    if (!confirm(`Strike "${quest.title}" from the log? It will no longer count toward their rank.`)) return;
    try {
      await deleteDoc(doc(db, 'quests', quest.id));
    } catch (err) {
      alert(`That did not go through: ${err.message}`);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
      <div className="space-y-3">
        <Ribbon>Quests</Ribbon>
        <p className="text-center text-[var(--color-text-secondary)] sm:text-lg max-w-md mx-auto text-balance">
          Some are important. Some are useful. Some are ridiculous. Each one you see through raises your rank.
        </p>
      </div>

      {!user ? (
        <div className={`${card} text-center space-y-3`}>
          <p>Sign in to submit the quests you have completed and raise your rank.</p>
          <button onClick={onSignIn} className="iron py-2 rounded-md font-bold">
            Sign in
          </button>
        </div>
      ) : (
        <>
          <section className={`${card} flourished !px-6 !py-5`} aria-label="Your rank">
            <QuestRank uid={user.uid} full own />
          </section>

          {toConfirm.length > 0 && (
            <section className={card}>
              <h2 className={h2}>Waiting on you</h2>
              <p className={lede}>
                {isQuestmaster
                  ? 'Quests sent to the Questmasters, and to any faction. Confirm what you know was done.'
                  : 'Quests people say they completed for your faction.'}
              </p>
              <ul className="ink-divide">
                {toConfirm.map((q) => (
                  <ToConfirm key={q.id} quest={q} user={user} />
                ))}
              </ul>
            </section>
          )}

          <SubmitQuest user={user} />

          {mine.length > 0 && (
            <section className={card}>
              <h2 className={`${h2} mb-1`}>Your quests</h2>
              <ul className="ink-divide">
                {mine.map((q) => (
                  <MyQuest key={q.id} quest={q} />
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      <section>
        <h2 className="font-heading text-2xl leading-tight text-center text-[var(--color-text-primary)] mb-3">Lately seen through</h2>
        {loading ? (
          <p className="text-center text-[var(--color-text-light)]">Loading…</p>
        ) : recent.length === 0 ? (
          <p className="text-center text-[var(--color-text-secondary)]">No quests confirmed yet. Find a faction leader and ask for one.</p>
        ) : (
          <ul className={`${card} ink-divide`}>
            {recent.slice(0, 30).map((q) => {
              const { faction } = giverOf(q);
              return (
                <li key={q.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <Person uid={q.userId} />
                    <span className={`${meta} flex-shrink-0`}>{ago(q.decidedAt)}</span>
                  </div>
                  <div className="flex items-start gap-3 mt-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-lg leading-snug">{q.title}</p>
                      {faction && <p className={meta}>For <FactionName faction={faction} /></p>}
                      {q.honour && <p className="text-sm mt-1">Now known as <span className="italic font-medium">{q.honour}</span></p>}
                    </div>
                    <QuestSeal faction={faction} size={44} />
                  </div>
                  {q.story && <p className="text-[var(--color-text-secondary)] mt-1.5 whitespace-pre-line line-clamp-3">{q.story}</p>}
                  <QuestPhoto url={q.photoURL} />
                  {isQuestmaster && (
                    <button onClick={() => strike(q)} className="hit text-sm underline text-[var(--color-sunset-red)] mt-1.5">
                      Strike from the log
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};

export default Quests;
