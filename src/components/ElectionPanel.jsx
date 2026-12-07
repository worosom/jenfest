import { useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { Crown, Vote } from 'lucide-react';
import { db } from '../config/firebase';
import { useAuth } from '../hooks/useAuth';
import { useUsers } from '../hooks/useUsers';
import { useRemQuest } from '../hooks/useRemQuest';
import ProfilePicture from './ProfilePicture';

// Faction leader elections.
// Participants apply, everyone votes, and the votes advise: a Questmaster confirms the leader.
//
// elections/{factionId}                 { status: 'open' | 'closed' | 'decided', confirmedLeaderId }
// elections/{factionId}/candidates/{uid} { pitch, createdAt }
// elections/{factionId}/votes/{uid}      { candidateId, createdAt }

const ElectionPanel = ({ faction }) => {
  const { user } = useAuth();
  const { getUserById } = useUsers();
  const { isQuestmaster } = useRemQuest();
  const [election, setElection] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [votes, setVotes] = useState([]);
  const [pitch, setPitch] = useState('');
  const [applying, setApplying] = useState(false);
  const [busy, setBusy] = useState(false);

  const electionRef = doc(db, 'elections', faction.id);

  useEffect(() => {
    const ref = doc(db, 'elections', faction.id);
    const unsubs = [
      onSnapshot(ref, (snap) => setElection(snap.exists() ? snap.data() : null)),
      onSnapshot(collection(ref, 'candidates'), (snap) =>
        setCandidates(snap.docs.map((d) => ({ uid: d.id, ...d.data() }))),
      ),
      onSnapshot(collection(ref, 'votes'), (snap) =>
        setVotes(snap.docs.map((d) => ({ uid: d.id, ...d.data() }))),
      ),
    ];
    return () => unsubs.forEach((u) => u());
  }, [faction.id]);

  const status = election?.status;
  const isOpen = status === 'open';
  const tally = {};
  votes.forEach((v) => {
    tally[v.candidateId] = (tally[v.candidateId] || 0) + 1;
  });
  const ranked = [...candidates].sort((a, b) => (tally[b.uid] || 0) - (tally[a.uid] || 0));
  const topVotes = ranked.length ? tally[ranked[0].uid] || 0 : 0;
  const frontrunners = topVotes > 0 ? ranked.filter((c) => (tally[c.uid] || 0) === topVotes) : [];
  const myVote = user ? votes.find((v) => v.uid === user.uid)?.candidateId : null;
  const amCandidate = user && candidates.some((c) => c.uid === user.uid);

  const run = async (fn) => {
    setBusy(true);
    try {
      await fn();
    } catch (error) {
      console.error('Election action failed:', error);
      alert(`That didn't work: ${error.message}`);
    } finally {
      setBusy(false);
    }
  };

  const apply = () =>
    run(async () => {
      await setDoc(doc(electionRef, 'candidates', user.uid), {
        pitch: pitch.trim(),
        createdAt: serverTimestamp(),
      });
      setApplying(false);
      setPitch('');
    });

  const withdraw = () =>
    run(() => deleteDoc(doc(electionRef, 'candidates', user.uid)));

  const vote = (candidateId) =>
    run(() =>
      setDoc(doc(electionRef, 'votes', user.uid), { candidateId, createdAt: serverTimestamp() }),
    );

  // Questmaster controls. The faction doc mirrors the status so the faction list can show it.
  const setStatus = (nextStatus, extra = {}) =>
    run(async () => {
      const batch = writeBatch(db);
      batch.set(electionRef, { status: nextStatus, updatedAt: serverTimestamp(), ...extra }, { merge: true });
      batch.update(doc(db, 'factions', faction.id), { electionStatus: nextStatus, ...(extra.confirmedLeaderId ? { leaderId: extra.confirmedLeaderId } : {}) });
      await batch.commit();
    });

  const startNewElection = () => {
    if (!confirm(`Start a new election for ${faction.name}? Previous candidates and votes are cleared.`)) return;
    run(async () => {
      const [oldCandidates, oldVotes] = await Promise.all([
        getDocs(collection(electionRef, 'candidates')),
        getDocs(collection(electionRef, 'votes')),
      ]);
      const batch = writeBatch(db);
      oldCandidates.docs.forEach((d) => batch.delete(d.ref));
      oldVotes.docs.forEach((d) => batch.delete(d.ref));
      batch.set(electionRef, { status: 'open', openedAt: serverTimestamp(), confirmedLeaderId: null });
      batch.update(doc(db, 'factions', faction.id), { electionStatus: 'open' });
      await batch.commit();
    });
  };

  const confirmLeader = (uid) => {
    const name = getUserById(uid)?.displayName || 'this candidate';
    if (!confirm(`Confirm ${name} as leader of ${faction.name}?`)) return;
    setStatus('decided', { confirmedLeaderId: uid });
  };

  if (!election && !isQuestmaster) return null;

  return (
    <section className="bg-[var(--color-sand-light)] border-2 border-[var(--color-sunset-orange)] rounded-lg p-4 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-xl font-bold text-[var(--color-text-primary)] flex items-center gap-2">
          <Vote size={20} className="text-[var(--color-sunset-orange)]" />
          Leadership Election
        </h2>
        {status && (
          <span className="text-xs font-bold uppercase tracking-wide text-[var(--color-text-light)]">
            {status === 'open' ? 'Voting open' : status === 'closed' ? 'Voting closed' : 'Decided'}
          </span>
        )}
      </div>

      {!election ? (
        <p className="text-sm text-[var(--color-text-secondary)]">No election has been called for this faction.</p>
      ) : (
        <>
          <p className="text-sm text-[var(--color-text-secondary)]">
            {isOpen
              ? 'Anyone may apply to lead. Everyone may vote. The votes advise; a Questmaster decides.'
              : status === 'closed'
                ? 'Voting has closed. The Questmasters are deliberating.'
                : 'The Questmasters have spoken.'}
          </p>

          {ranked.length === 0 ? (
            <p className="text-sm italic text-[var(--color-text-light)]">No one has stepped forward yet.</p>
          ) : (
            <ul className="space-y-2">
              {ranked.map((c) => {
                const person = getUserById(c.uid);
                const count = tally[c.uid] || 0;
                const isFront = frontrunners.some((f) => f.uid === c.uid);
                const isConfirmed = election.confirmedLeaderId === c.uid;
                return (
                  <li key={c.uid} className="bg-white rounded-lg p-3 border border-[var(--color-warm-gray-300)]">
                    <div className="flex items-center gap-3">
                      <ProfilePicture src={person?.photoURL} alt={person?.displayName} size="sm" />
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-[var(--color-text-primary)] flex items-center gap-2 flex-wrap">
                          {person?.displayName || 'A mysterious stranger'}
                          {isConfirmed && (
                            <span className="text-xs text-white bg-[var(--color-grass)] px-2 py-0.5 rounded-full flex items-center gap-1">
                              <Crown size={12} /> Leader
                            </span>
                          )}
                          {!isConfirmed && isFront && (
                            <span className="text-xs text-white bg-[var(--color-sunset-orange)] px-2 py-0.5 rounded-full">
                              Frontrunner
                            </span>
                          )}
                        </div>
                        {c.pitch && <p className="text-sm text-[var(--color-text-secondary)] mt-0.5">{c.pitch}</p>}
                      </div>
                      <div className="text-right flex-shrink-0">
                        <div className="text-lg font-bold text-[var(--color-text-primary)]">{count}</div>
                        <div className="text-xs text-[var(--color-text-light)]">vote{count === 1 ? '' : 's'}</div>
                      </div>
                    </div>
                    <div className="flex gap-2 mt-2 justify-end flex-wrap">
                      {isOpen && user && (
                        <button
                          disabled={busy || myVote === c.uid}
                          onClick={() => vote(c.uid)}
                          className="text-sm px-3 py-1 rounded-lg font-medium bg-[var(--color-clay)] text-white hover:bg-[var(--color-clay-dark)] disabled:opacity-60 transition-colors"
                        >
                          {myVote === c.uid ? '✓ Your vote' : myVote ? 'Change vote' : 'Vote'}
                        </button>
                      )}
                      {isQuestmaster && status !== 'decided' && (
                        <button
                          disabled={busy}
                          onClick={() => confirmLeader(c.uid)}
                          className="text-sm px-3 py-1 rounded-lg font-medium bg-[var(--color-leather)] text-white hover:bg-[var(--color-leather-dark)] disabled:opacity-60 transition-colors"
                        >
                          Confirm as leader
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {isOpen && user && !amCandidate && (
            applying ? (
              <div className="space-y-2">
                <textarea
                  value={pitch}
                  onChange={(e) => setPitch(e.target.value)}
                  rows={3}
                  maxLength={500}
                  placeholder={`Why should you lead ${faction.name}?`}
                  className="w-full p-2 rounded-lg border border-[var(--color-warm-gray-300)] bg-white text-sm"
                />
                <div className="flex gap-2 justify-end">
                  <button onClick={() => setApplying(false)} className="text-sm px-3 py-1 text-[var(--color-text-secondary)]">
                    Cancel
                  </button>
                  <button
                    disabled={busy}
                    onClick={apply}
                    className="text-sm px-3 py-1 rounded-lg font-medium bg-[var(--color-sunset-orange)] text-white disabled:opacity-60"
                  >
                    Submit application
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setApplying(true)}
                className="w-full text-sm py-2 rounded-lg font-medium border-2 border-dashed border-[var(--color-sunset-orange)] text-[var(--color-sunset-orange)] hover:bg-white transition-colors"
              >
                Apply to lead {faction.name}
              </button>
            )
          )}

          {isOpen && amCandidate && (
            <button onClick={withdraw} disabled={busy} className="text-xs text-[var(--color-text-light)] underline">
              Withdraw my application
            </button>
          )}
        </>
      )}

      {isQuestmaster && (
        <div className="border-t border-[var(--color-warm-gray-300)] pt-3 flex flex-wrap gap-2">
          <span className="text-xs font-bold uppercase tracking-wide text-[var(--color-text-light)] w-full">Questmaster</span>
          {(!election || status === 'decided') && (
            <button disabled={busy} onClick={startNewElection} className="text-sm px-3 py-1 rounded-lg bg-[var(--color-sunset-orange)] text-white disabled:opacity-60">
              {election ? 'Start a new election' : 'Call an election'}
            </button>
          )}
          {status === 'open' && (
            <button disabled={busy} onClick={() => setStatus('closed')} className="text-sm px-3 py-1 rounded-lg bg-[var(--color-leather)] text-white disabled:opacity-60">
              Close voting
            </button>
          )}
          {status === 'closed' && (
            <button disabled={busy} onClick={() => setStatus('open')} className="text-sm px-3 py-1 rounded-lg bg-[var(--color-leather-light)] text-white disabled:opacity-60">
              Reopen voting
            </button>
          )}
        </div>
      )}
    </section>
  );
};

export default ElectionPanel;
