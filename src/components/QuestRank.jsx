import { useQuests } from '../hooks/useQuests';

// A character's rank: the seal of their rank, its name, and the titles leaders have granted them.
// `full` adds the way to the next rank, for the Quests tab.
const QuestRank = ({ uid, full = false, own = false }) => {
  const { rankOf, honoursOf, confirmedCountOf, loading } = useQuests();
  if (!uid || loading) return null;
  const { rank, level, next, toNext, progress } = rankOf(uid);
  const honours = honoursOf(uid);
  const done = confirmedCountOf(uid);

  if (!full) {
    return (
      <span className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm text-left" title={rank.text}>
        <span className={`badge-seal badge-seal-sm ${level > 1 ? 'gilt' : 'wax-seal'}`} aria-hidden="true">
          {rank.sigil}
        </span>
        <span className="whitespace-nowrap">
          <span className="font-bold text-[var(--color-text-primary)]">{rank.name}</span>
          <span className="text-[var(--color-text-light)]">, level {level}</span>
        </span>
        {honours.length > 0 && (
          <span className="basis-full pl-[calc(1.65rem+0.375rem)] italic text-[var(--color-text-secondary)]">{honours.join(', ')}</span>
        )}
      </span>
    );
  }

  return (
    <div className="flex items-start gap-4">
      <span className={`badge-seal ${level > 1 ? 'gilt' : 'wax-seal'} !w-16 !h-16 !text-3xl flex-shrink-0 mt-1`} aria-hidden="true">
        {rank.sigil}
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-sm text-[var(--color-text-light)]">Level {level}</div>
        <div className="font-display text-3xl leading-none mt-1">{rank.name}</div>
        <p className="text-[var(--color-text-secondary)] leading-snug mt-1 text-pretty">{rank.text}</p>
        {next && (
          <div className="mt-3">
            <div
              className="h-2 rounded-full bg-black/15 overflow-hidden"
              role="progressbar"
              aria-valuemin={rank.need}
              aria-valuemax={next.need}
              aria-valuenow={done}
              aria-label={`Quests toward ${next.name}`}
            >
              <div className="h-full gilt transition-[width] duration-700" style={{ width: `${progress * 100}%` }} />
            </div>
            <p className="text-sm text-[var(--color-text-light)] mt-1.5">
              {toNext} more confirmed {toNext === 1 ? 'quest' : 'quests'} {own ? 'and you become' : 'to'} {next.name}.
            </p>
          </div>
        )}
        {honours.length > 0 && (
          <p className="mt-3 text-sm">
            <span className="text-[var(--color-text-light)]">Titles granted: </span>
            <span className="italic font-medium">{honours.join(', ')}</span>
          </p>
        )}
      </div>
    </div>
  );
};

export default QuestRank;
