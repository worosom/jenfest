import { Link } from 'react-router-dom';
import { Plus, Vote } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useUsers } from '../hooks/useUsers';
import { useRemQuest } from '../hooks/useRemQuest';
import FactionBadge from '../components/FactionBadge';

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
      <div>
        <h1 className="font-display text-3xl font-bold text-[var(--color-text-primary)]">Factions</h1>
        <p className="text-[var(--color-text-secondary)] mt-1">
          Visit other factions. Trade with them. Help them. Spy on them. Befriend them. Rival them.
        </p>
      </div>

      {user && (
        <div className="bg-[var(--color-sand-light)] border border-[var(--color-warm-gray-300)] rounded-lg p-4 flex items-center justify-between gap-3">
          <div className="text-sm text-[var(--color-text-secondary)]">
            <div className="mb-1">You walk with</div>
            <FactionBadge uid={user.uid} factionId={effectiveFactionId(user.uid, userProfile?.factionId)} size="lg" />
          </div>
          <Link
            to="/factions/new"
            className="flex items-center gap-1 bg-[var(--color-clay)] hover:bg-[var(--color-clay-dark)] text-white text-sm font-medium px-3 py-2 rounded-lg transition-colors"
          >
            <Plus size={16} /> Found a faction
          </Link>
        </div>
      )}

      {factionsLoading ? (
        <div className="text-[var(--color-text-light)]">Loading…</div>
      ) : factionList.length === 0 ? (
        <div className="bg-[var(--color-sand-light)] border border-[var(--color-warm-gray-300)] rounded-lg p-6 text-[var(--color-text-secondary)]">
          The factions have not yet gathered.
          {isQuestmaster && (
            <>
              {' '}Seed the main factions from the{' '}
              <Link to="/questmaster" className="underline font-medium">Questmaster Hall</Link>.
            </>
          )}
        </div>
      ) : (
        <div className="grid gap-3">
          {factionList.map((f) => {
            const leader = f.leaderId ? getUserById(f.leaderId) : null;
            return (
              <Link
                key={f.id}
                to={`/factions/${f.id}`}
                className="block bg-[var(--color-sand-light)] border border-[var(--color-warm-gray-300)] rounded-lg shadow hover:shadow-lg transition-shadow overflow-hidden"
              >
                <div className="flex">
                  <div className="w-2 flex-shrink-0" style={{ backgroundColor: f.color }} />
                  <div className="p-4 flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-xl font-bold text-[var(--color-text-primary)] truncate">
                        <span className="mr-2">{f.emoji}</span>
                        {f.name}
                      </h2>
                      {f.electionStatus === 'open' && (
                        <span className="flex items-center gap-1 text-xs font-bold text-white bg-[var(--color-sunset-orange)] px-2 py-0.5 rounded-full flex-shrink-0">
                          <Vote size={12} /> Election open
                        </span>
                      )}
                    </div>
                    {f.motto && <p className="italic text-sm text-[var(--color-text-secondary)] mt-1">"{f.motto}"</p>}
                    <p className="text-sm text-[var(--color-text-secondary)] mt-1 line-clamp-2">{f.description}</p>
                    <div className="flex items-center gap-3 text-xs text-[var(--color-text-light)] mt-2">
                      <span>{memberCounts[f.id] || 0} folk</span>
                      <span>·</span>
                      <span>
                        {leader ? `👑 ${f.leaderTitle || 'Leader'}: ${leader.displayName}` : 'No leader yet'}
                      </span>
                      {!f.isMain && (
                        <>
                          <span>·</span>
                          <span>Newly founded</span>
                        </>
                      )}
                    </div>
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
