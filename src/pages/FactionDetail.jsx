import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { doc, updateDoc } from 'firebase/firestore';
import { formatDistanceToNow } from 'date-fns';
import { ArrowLeft, Crown, Pencil } from 'lucide-react';
import { db } from '../config/firebase';
import { useAuth } from '../hooks/useAuth';
import { useUsers } from '../hooks/useUsers';
import { useRemQuest } from '../hooks/useRemQuest';
import { FACTION_SECTIONS, hasValue } from '../data/factionSchema';
import { COMMON_FOLK_ID } from '../data/factions';
import ElectionPanel from '../components/ElectionPanel';
import { FactionBanner } from '../components/Heraldry';
import ProfilePicture from '../components/ProfilePicture';

const FieldValue = ({ field, value }) =>
  field.type === 'list' ? (
    <ul className="list-disc list-inside space-y-0.5">
      {value.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  ) : (
    <p className="whitespace-pre-line">{value}</p>
  );

const FactionDetail = ({ onViewUserProfile }) => {
  const { factionId } = useParams();
  const { user, userProfile } = useAuth();
  const { users, getUserById } = useUsers();
  const { getFaction, factionsLoading, effectiveFactionId, isBanned, isCitizen, isQuestmaster } = useRemQuest();
  const [busy, setBusy] = useState(false);

  const faction = getFaction(factionId);

  if (factionsLoading) {
    return <div className="p-6 text-[var(--color-text-light)]">Loading…</div>;
  }
  if (!faction) {
    return (
      <div className="max-w-2xl mx-auto p-6 space-y-3">
        <p className="text-[var(--color-text-secondary)]">No such faction is known to the Chronicler.</p>
        <Link to="/factions" className="underline text-[var(--color-clay)]">Back to the factions</Link>
      </div>
    );
  }

  if (faction.dissolved) {
    const by = faction.dissolvedBy ? getUserById(faction.dissolvedBy)?.displayName : null;
    const when = faction.dissolvedAt?.toDate ? formatDistanceToNow(faction.dissolvedAt.toDate(), { addSuffix: true }) : 'just now';
    const restore = async () => {
      if (!confirm(`Restore ${faction.name}? Everyone still pledged to it walks with it again.`)) return;
      setBusy(true);
      try {
        await updateDoc(doc(db, 'factions', faction.id), { dissolved: false, dissolvedAt: null, dissolvedBy: null });
      } catch (error) {
        alert(`That didn't work: ${error.message}`);
      } finally {
        setBusy(false);
      }
    };
    return (
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        <Link to="/factions" className="hit inline-flex items-center gap-1 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
          <ArrowLeft size={16} /> All factions
        </Link>
        <div className="grayscale opacity-70">
          <FactionBanner faction={faction} />
        </div>
        <div className="vellum rounded-sm p-4 space-y-3 shadow-[0_6px_14px_-4px_rgba(0,0,0,0.6)]">
          <h1 className="font-heading text-2xl">{faction.name} has dissolved</h1>
          <p className="text-[var(--color-text-secondary)]">
            It was dissolved {when}{by ? ` by ${by}` : ''}. Its people returned to the Common Folk.
          </p>
          {isQuestmaster && (
            <button onClick={restore} disabled={busy} className="iron py-2 rounded-md font-medium disabled:opacity-60">
              Restore {faction.name}
            </button>
          )}
        </div>
      </div>
    );
  }

  const leader = faction.leaderId ? getUserById(faction.leaderId) : null;
  const isLeader = user && faction.leaderId === user.uid;
  const members = Object.entries(users)
    .filter(([uid, u]) => effectiveFactionId(uid, u.factionId) === faction.id)
    .map(([uid, u]) => ({ uid, ...u }));

  const myFactionId = user ? effectiveFactionId(user.uid, userProfile?.factionId) : null;
  const isMember = myFactionId === faction.id;
  const iAmBanned = user && isBanned(faction.id, user.uid);

  const setPledge = async (nextFactionId) => {
    setBusy(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), { factionId: nextFactionId });
    } catch (error) {
      console.error('Error changing faction:', error);
      alert(`That didn't work: ${error.message}`);
    } finally {
      setBusy(false);
    }
  };

  const publicSections = FACTION_SECTIONS.filter((s) => !s.private)
    .map((s) => ({ ...s, fields: s.fields.filter((f) => !f.private && hasValue(faction[f.key])) }))
    .filter((s) => s.fields.length > 0);

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
      <Link to="/factions" className="hit inline-flex items-center gap-1 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
        <ArrowLeft size={16} /> All factions
      </Link>

      <header className="space-y-5">
        <h1 className="sr-only">{faction.name}</h1>
        <FactionBanner faction={faction} />
        <div className="vellum nailed flourished rounded-sm px-5 pt-8 pb-5 space-y-3 shadow-[0_6px_14px_-4px_rgba(0,0,0,0.6)]">
          <p className="drop-cap text-[var(--color-text-secondary)]">{faction.description}</p>
          <div className="flex items-center gap-2 text-sm">
            <Crown size={16} className="text-[var(--color-sunset-orange)]" />
            {leader ? (
              <button onClick={() => onViewUserProfile?.(faction.leaderId)} className="hit flex items-center gap-2 hover:underline">
                <ProfilePicture src={leader.photoURL} alt={leader.displayName} size="xs" />
                <span>
                  <strong>{faction.leaderTitle || 'Leader'}</strong>: {leader.displayName}
                </span>
              </button>
            ) : (
              <span className="text-[var(--color-text-light)]">This faction has no leader yet.</span>
            )}
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            {user && !isMember && faction.id !== COMMON_FOLK_ID && (
              iAmBanned ? (
                <span className="text-sm text-[var(--color-sunset-red)] font-medium">
                  You have been excommunicated from this faction.
                </span>
              ) : (
                <button
                  disabled={busy}
                  onClick={() => setPledge(faction.id)}
                  className="iron py-2 rounded-md font-medium disabled:opacity-60"
                >
                  Pledge to {faction.name}
                </button>
              )
            )}
            {user && isMember && faction.id !== COMMON_FOLK_ID && !isLeader && (
              <button
                disabled={busy}
                onClick={() => confirm(`Leave ${faction.name} and return to the Common Folk?`) && setPledge(null)}
                className="px-4 py-2 rounded-md font-medium border border-[var(--color-warm-gray-300)] text-[var(--color-text-secondary)] hover:bg-black/5 disabled:opacity-60"
              >
                Leave faction
              </button>
            )}
            {user && isMember && faction.id === COMMON_FOLK_ID && (
              <span className="text-sm text-[var(--color-text-secondary)]">You are among the Common Folk.</span>
            )}
            {(isLeader || isQuestmaster) && (
              <Link
                to={`/factions/${faction.id}/lead`}
                className="iron flex items-center gap-1.5 py-2 rounded-md font-medium"
              >
                <Pencil size={16} /> Leader dashboard
              </Link>
            )}
          </div>
        </div>
      </header>

      <ElectionPanel faction={faction} />

      {publicSections.map((section) => (
        <section key={section.id} className="vellum rounded-sm p-4 shadow-[0_6px_14px_-4px_rgba(0,0,0,0.6)]">
          <h2 className="font-heading text-xl text-[var(--color-text-primary)] mb-3">{section.title}</h2>
          <dl className="space-y-3">
            {section.fields.map((field) => (
              <div key={field.key}>
                <dt className="text-sm italic text-[var(--color-clay)]">{field.label}</dt>
                <dd className="text-[var(--color-text-secondary)]">
                  <FieldValue field={field} value={faction[field.key]} />
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}

      <section className="vellum rounded-sm p-4 shadow-[0_6px_14px_-4px_rgba(0,0,0,0.6)]">
        <h2 className="font-heading text-xl text-[var(--color-text-primary)] mb-3">
          Members <span className="text-base font-normal text-[var(--color-text-light)]">({members.length})</span>
        </h2>
        {members.length === 0 ? (
          <p className="text-sm italic text-[var(--color-text-light)]">No one walks with this faction yet.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {members.map((m) => (
              <button
                key={m.uid}
                onClick={() => onViewUserProfile?.(m.uid)}
                className="flex items-center gap-2 bg-white rounded-full pl-1 pr-3 py-1 border border-[var(--color-warm-gray-300)] hover:shadow"
              >
                <ProfilePicture src={m.photoURL} alt={m.displayName} size="xs" />
                <span className="text-sm">{m.displayName}</span>
                {faction.leaderId === m.uid && <span title="Leader">👑</span>}
                {faction.leaderId !== m.uid && isCitizen(faction.id, m.uid) && <span title="Citizen">📜</span>}
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default FactionDetail;
