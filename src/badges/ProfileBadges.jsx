import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useProfileBadges } from './useProfileBadges';

const STRIP_MAX = 6;

const Seal = ({ level, sigil, size = 'sm' }) => (
  <span
    className={`badge-seal badge-seal-${size} ${level === 'gold' ? 'gilt' : level === 'wax' ? 'wax-seal' : 'badge-seal-empty'}`}
    aria-hidden="true"
  >
    {sigil}
  </span>
);

const Collection = ({ levels, own, name, onClose }) => {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const earned = levels.filter((l) => l.level);
  const rest = levels.filter((l) => !l.level);
  const row = ({ badge, level, current, next, value }) => (
    <li key={badge.id} className="flex items-center gap-3 py-2">
      <Seal level={level} sigil={badge.sigil} size="md" />
      <span className="min-w-0 flex-1">
        <span className="block font-bold leading-tight">{current ? current.name : (badge.wax || badge.gold).name}</span>
        <span className="block text-sm text-[var(--color-text-secondary)]">{current ? current.text : (badge.wax || badge.gold).text}</span>
        {level === 'wax' && next && (
          <span className="block text-xs text-[var(--color-text-light)] mt-0.5">
            Next: {next.name}
            {!badge.game && badge.stat !== 'faction' ? ` (${value} of ${next.need})` : ''}. {next.text}
          </span>
        )}
      </span>
    </li>
  );

  return (
    <div className="fixed inset-0 z-[80] bg-black/70 flex items-center justify-center p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Badges"
        className="vellum rounded-lg max-w-md w-full max-h-[85dvh] flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-2">
          <h2 className="font-display text-2xl leading-tight">{own ? 'Your badges' : name ? `${name}’s badges` : 'Badges'}</h2>
          <button onClick={onClose} aria-label="Close badges" className="hit p-1 text-[var(--color-text-secondary)]">
            <X size={22} />
          </button>
        </div>
        <div className="overflow-y-auto px-5 pb-5">
          <p className="text-sm text-[var(--color-text-light)] mb-2">
            A wax seal is pressed the first time; gold leaf is earned by doing it often, or seeing it through.
          </p>
          {earned.length > 0 ? (
            <ul className="divide-y divide-[var(--color-warm-gray-300)]/60">{earned.map(row)}</ul>
          ) : (
            <p className="py-2">{own ? 'No badges yet. Post a note, reply, or play a game to earn your first.' : 'No badges yet.'}</p>
          )}
          {rest.length > 0 && (
            <>
              <h3 className="font-display text-xl mt-4 mb-1">{own ? 'Still to earn' : 'Not yet earned'}</h3>
              <ul className="divide-y divide-[var(--color-warm-gray-300)]/60 opacity-80">{rest.map(row)}</ul>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

// A short row of seals beside someone's faction. Tapping it opens their whole collection.
const ProfileBadges = ({ uid, name }) => {
  const { levels, loading, own } = useProfileBadges(uid);
  const [open, setOpen] = useState(false);
  const earned = levels.filter((l) => l.level).sort((a, b) => (a.level === b.level ? 0 : a.level === 'gold' ? -1 : 1));
  if (!uid || (loading && !earned.length)) return null;
  if (!earned.length && !own) return null;

  const shown = earned.slice(0, STRIP_MAX);
  const more = earned.length - shown.length;
  const label = earned.length
    ? `${earned.length} ${earned.length === 1 ? 'badge' : 'badges'}: ${earned.map((l) => l.current.name).join(', ')}. Show all.`
    : 'No badges yet. Show what can be earned.';

  return (
    <>
      <button onClick={() => setOpen(true)} aria-label={label} className="hit inline-flex items-center gap-1 align-middle">
        {shown.length ? (
          <>
            <span className="flex -space-x-1.5">
              {shown.map((l) => (
                <Seal key={l.badge.id} level={l.level} sigil={l.badge.sigil} />
              ))}
            </span>
            {more > 0 && <span className="text-xs font-bold text-[var(--color-text-secondary)] ml-1">+{more}</span>}
          </>
        ) : (
          <span className="text-sm text-[var(--color-clay)] font-bold underline-offset-2 hover:underline">No badges yet</span>
        )}
      </button>
      {open && <Collection levels={levels} own={own} name={name} onClose={() => setOpen(false)} />}
    </>
  );
};

export default ProfileBadges;
