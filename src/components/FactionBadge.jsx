import { Link } from 'react-router-dom';
import { useRemQuest } from '../hooks/useRemQuest';
import { useUsers } from '../hooks/useUsers';
import { MAIN_FACTIONS } from '../data/factions';
import { WaxSeal } from './Heraldry';

// Shows the faction a participant belongs to. Pass either a factionId, or a uid to look it up.
const FactionBadge = ({ uid, factionId, size = 'sm', link = true }) => {
  const { getFaction, effectiveFactionId, isCitizen } = useRemQuest();
  const { getUserById } = useUsers();

  const id = factionId || effectiveFactionId(uid, getUserById(uid)?.factionId);
  const faction = getFaction(id) || MAIN_FACTIONS.find((f) => f.id === id);
  if (!faction) return null;

  const isLeader = uid && faction.leaderId === uid;
  const citizen = uid && isCitizen(id, uid);

  const content = (
    <span
      className={`inline-flex items-center gap-1.5 font-medium text-[var(--color-text-primary)] ${size === 'lg' ? 'text-base' : 'text-sm'}`}
      title={isLeader ? `${faction.leaderTitle || 'Leader'} of ${faction.name}` : faction.name}
    >
      <WaxSeal color={faction.color} emblem={faction.emoji} size={size === 'lg' ? 30 : 22} />
      <span className="truncate max-w-[14rem]">{faction.name}</span>
      {isLeader && <span title="Faction leader">👑</span>}
      {!isLeader && citizen && <span title="Citizen">📜</span>}
    </span>
  );

  if (!link) return content;
  return (
    <Link to={`/factions/${faction.id}`} onClick={(e) => e.stopPropagation()} className="hit inline-block">
      {content}
    </Link>
  );
};

export default FactionBadge;
