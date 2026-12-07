import { GAME_BADGES } from '../games/badges';
import { AGES } from '../games/remsweeper/ages';

// The seals someone has earned in the games. On your own profile, games you have not played yet
// are shown too, as an invitation; on anyone else's, only what they have earned.
const GameBadges = ({ games, own = false }) => {
  const rows = Object.entries(GAME_BADGES).map(([id, badge]) => {
    const record = games?.[id] || {};
    const level = record.completedAt ? 'completed' : record.triedAt ? 'tried' : null;
    let text = level ? badge[level].text : `Play ${badge.game} from the Games in the Feed.`;
    if (id === 'remsweeper' && record.ages?.length) {
      const names = AGES.filter((a) => record.ages.includes(a.id)).map((a) => a.name);
      text = `Survived ${names.length} of the four Ages: ${names.join(', ')}.`;
    }
    return { id, badge, level, text };
  });
  const shown = own ? rows : rows.filter((r) => r.level);
  if (!shown.length) return null;

  return (
    <section className="vellum border border-[var(--color-warm-gray-300)] rounded-lg shadow-lg p-5 mb-6" aria-labelledby="badges-heading">
      <h2 id="badges-heading" className="font-display text-2xl text-[var(--color-text-primary)] mb-3">
        Badges
      </h2>
      <ul className="space-y-3">
        {shown.map(({ id, badge, level, text }) => (
          <li key={id} className="flex items-center gap-3">
            <span
              className={`badge-seal ${level === 'completed' ? 'gilt' : level === 'tried' ? 'wax-seal' : 'badge-seal-empty'}`}
              aria-hidden="true"
            >
              {badge.sigil}
            </span>
            <span className="min-w-0">
              <span className="block font-bold leading-tight">
                {level ? badge[level].name : badge.game}
                {level === 'tried' && <span className="font-normal text-sm text-[var(--color-text-light)]"> (tried)</span>}
                {level === 'completed' && <span className="font-normal text-sm text-[var(--color-text-light)]"> (completed)</span>}
                {!level && <span className="font-normal text-sm text-[var(--color-text-light)]"> (not yet played)</span>}
              </span>
              <span className="block text-sm text-[var(--color-text-secondary)]">{text}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default GameBadges;
