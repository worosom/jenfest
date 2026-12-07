import { Link } from 'react-router-dom';
import { Plus, Vote } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useUsers } from '../hooks/useUsers';
import { useRemQuest } from '../hooks/useRemQuest';
import FactionBadge from '../components/FactionBadge';
import { FactionBanner, Ribbon } from '../components/Heraldry';

const Factions = () => {
  const { user, userProfile } = useAuth();
  const { users, getUserById } = useUsers();
  const { factionList, factionsLoading, effectiveFactionId, isQuestmaster } = useRemQuest();

  const memberCounts = {};
  Object.entries(users).forEach(([uid, u]) => {
    const id = effectiveFactionId(uid, u.factionId);
    memberCounts[id] = (memberCounts[id] || 0) + 1;
  });

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
      <div className="space-y-3">
        <Ribbon>Factions</Ribbon>
        <p className="text-center text-[var(--color-text-secondary)] text-lg">
          Visit other factions. Trade with them. Help them. Spy on them. Befriend them. Rival them.
        </p>
      </div>

      {user && (
        <div className="vellum rounded-sm p-4 flex flex-wrap items-center justify-between gap-3 shadow-[0_6px_14px_-4px_rgba(0,0,0,0.6)]">
          <div className="text-[var(--color-text-secondary)]">
            <div className="text-sm mb-1">You walk with</div>
            <FactionBadge uid={user.uid} factionId={effectiveFactionId(user.uid, userProfile?.factionId)} size="lg" />
          </div>
          <Link to="/factions/new" className="iron flex items-center gap-1.5 text-sm font-medium py-2 rounded-md flex-shrink-0">
            <Plus size={16} /> Found a faction
          </Link>
        </div>
      )}

      {factionsLoading ? (
        <div className="text-center text-[var(--color-text-light)]">Loading…</div>
      ) : factionList.length === 0 ? (
        <div className="vellum rounded-sm p-6 text-[var(--color-text-secondary)]">
          The factions have not yet gathered.
          {isQuestmaster && (
            <>
              {' '}Gather the main factions in the{' '}
              <Link to="/questmaster" className="underline font-medium">Questmaster Hall</Link>.
            </>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-7 pt-2">
          {factionList.map((f) => {
            const leader = f.leaderId ? getUserById(f.leaderId) : null;
            return (
              <Link key={f.id} to={`/factions/${f.id}`} className="block group">
                <div className="transition-transform group-hover:-translate-y-0.5 group-active:translate-y-0.5">
                  <FactionBanner faction={f} size="small" />
                </div>
                <div className="text-center text-sm mt-2 text-[var(--color-text-secondary)] leading-snug">
                  {f.electionStatus === 'open' && (
                    <div className="inline-flex items-center gap-1 brass rounded px-2 py-0.5 text-xs font-bold mb-1">
                      <Vote size={12} /> Voting open
                    </div>
                  )}
                  <div>{leader ? `👑 ${leader.displayName}` : 'No leader yet'}</div>
                  <div className="text-[var(--color-text-light)]">
                    {memberCounts[f.id] || 0} {(memberCounts[f.id] || 0) === 1 ? 'soul' : 'souls'}
                    {!f.isMain && ', newly founded'}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Factions;
