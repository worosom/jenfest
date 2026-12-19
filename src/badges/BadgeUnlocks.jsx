import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { animate, createScope, createTimeline, splitText, stagger, utils } from 'animejs';
import { useAuth } from '../hooks/useAuth';
import { useProfileBadges } from './useProfileBadges';
import { useQuests } from '../hooks/useQuests';
import { RANK, markSeen, readSeen, subscribeSeen, writeSeen } from './seen';

const SPARKS = 16;

// One badge, earned: the seal falls and is pressed home, rings spread from the impact,
// sparks fly, and the name is written in. Gold leaf also catches the light.
const Ceremony = ({ item, onDone }) => {
  const root = useRef(null);
  const timeline = useRef(null);
  const loops = useRef([]);
  const [finished, setFinished] = useState(false);
  const gold = item.level === 'gold';

  useEffect(() => {
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const splits = [];
    const startLoops = () => {
      if (loops.current.length) return;
      loops.current.push(
        animate('.bc-seal-wrap', { y: [0, -7], duration: 1800, ease: 'inOutSine', loop: true, alternate: true }),
      );
      if (gold) loops.current.push(animate('.bc-rays', { rotate: [0, 360], duration: 24000, ease: 'linear', loop: true }));
    };

    const scope = createScope({ root }).add(() => {
      const name = splitText('.bc-name', { chars: true });
      splits.push(name);

      utils.set('.bc-veil', { opacity: 0 });
      utils.set('.bc-rays', { opacity: 0, scale: 0.6 });
      utils.set('.bc-seal-wrap', { y: -320, rotate: -28, scale: 0.7, opacity: 0 });
      utils.set('.bc-shadow', { opacity: 0, scaleX: 0.3 });
      utils.set('.bc-ring', { opacity: 0, scale: 0.4 });
      utils.set('.bc-spark', { opacity: 0, x: 0, y: 0, scale: 1 });
      utils.set('.bc-shine', { x: '-130%' });
      utils.set('.bc-kicker', { opacity: 0, y: 10 });
      utils.set(name.chars, { opacity: 0, y: 20, rotate: () => utils.random(-14, 14), filter: 'blur(4px)' });
      utils.set('.bc-text', { opacity: 0, y: 8 });
      utils.set('.bc-continue', { opacity: 0, y: 14 });

      const IMPACT = 760;
      const tl = createTimeline({ defaults: { ease: 'outCubic' }, onComplete: () => setFinished(true) });
      timeline.current = tl;
      tl.add('.bc-veil', { opacity: 1, duration: 450, ease: 'outQuad' }, 0)
        // The seal falls, quickening, and turns square as it lands
        .add('.bc-seal-wrap', { opacity: 1, duration: 150 }, 160)
        .add('.bc-seal-wrap', { y: 0, rotate: 0, scale: 1, duration: IMPACT - 160, ease: 'inQuad' }, 160)
        .add('.bc-shadow', { opacity: 0.55, scaleX: 1, duration: IMPACT - 160, ease: 'inQuad' }, 160)
        // Pressed home
        .add('.bc-seal', { scaleX: [1, 1.2, 0.95, 1.02, 1], scaleY: [1, 0.78, 1.06, 0.99, 1], duration: 620, ease: 'outQuad' }, IMPACT)
        .call(() => navigator.vibrate?.([18, 50, 12]), IMPACT)
        .add('.bc-ring', { opacity: [0.85, 0], scale: [0.5, 2.8], duration: 1100, ease: 'outCubic', delay: stagger(160) }, IMPACT)
        .add(
          '.bc-spark',
          {
            opacity: [1, 0],
            x: (_, i) => Math.cos((i / SPARKS) * Math.PI * 2) * utils.random(70, 150),
            y: (_, i) => Math.sin((i / SPARKS) * Math.PI * 2) * utils.random(70, 150),
            scale: [1.2, 0],
            duration: () => utils.random(650, 1050),
            ease: 'outExpo',
            delay: stagger(10, { from: 'random', seed: 4 }),
          },
          IMPACT,
        );
      if (gold) {
        tl.add('.bc-rays', { opacity: 0.55, scale: 1, duration: 1400, ease: 'outQuad' }, IMPACT)
          .add('.bc-shine', { x: '130%', duration: 900, ease: 'inOutSine' }, IMPACT + 350);
      }
      tl.call(startLoops, IMPACT + 700)
        .add('.bc-kicker', { opacity: 1, y: 0, duration: 500 }, IMPACT + 260)
        .add(name.chars, { opacity: 1, y: 0, rotate: 0, filter: 'blur(0px)', duration: 600, ease: 'outBack(1.6)', delay: stagger(38) }, IMPACT + 420)
        .add('.bc-text', { opacity: 1, y: 0, duration: 700 }, IMPACT + 420 + name.chars.length * 38 + 250)
        .add('.bc-continue', { opacity: 1, y: 0, duration: 650, ease: 'outBack(1.3)' }, IMPACT + 420 + name.chars.length * 38 + 550);

      if (reduceMotion) tl.seek(tl.duration);
    });

    const current = loops.current;
    return () => {
      current.forEach((a) => a.revert());
      current.length = 0;
      splits.forEach((s) => s.revert());
      scope.revert();
      timeline.current = null;
    };
  }, [gold]);

  // A tap before the end shows the end
  const skip = () => {
    if (finished || !timeline.current) return;
    timeline.current.seek(timeline.current.duration);
  };

  return (
    <div
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-label={`${item.kicker || 'Badge earned'}: ${item.current.name}`}
      data-ceremony
      className="fixed inset-0 z-[120] flex flex-col items-center justify-center px-6 text-center select-none overflow-hidden"
      onClick={skip}
    >
      <div className="bc-veil absolute inset-0" />
      {gold && <div className="bc-rays absolute" aria-hidden="true" />}

      <div className="relative w-56 h-56 grid place-items-center" aria-hidden="true">
        <span className="bc-ring" />
        <span className="bc-ring" />
        <span className="bc-ring" />
        {Array.from({ length: SPARKS }, (_, i) => (
          <span key={i} className={`bc-spark ${gold ? 'is-gold' : ''}`} />
        ))}
        <span className="bc-shadow" />
        <span className="bc-seal-wrap">
          <span className={`bc-seal badge-seal ${gold ? 'gilt' : 'wax-seal'}`}>
            <span className="bc-sigil">{item.badge.sigil}</span>
            {gold && <span className="bc-shine" />}
          </span>
        </span>
      </div>

      <div className="relative mt-6 max-w-sm">
        <p className="bc-kicker text-sm tracking-wide text-[#e9d9b4]">{item.kicker || (gold ? 'Gold leaf earned' : 'Badge earned')}</p>
        <h2 className="bc-name font-display text-[2.4rem] leading-tight mt-1 text-[#f3dfa6]">{item.current.name}</h2>
        <p className="bc-text mt-2 text-[#ece2c9]">{item.current.text}</p>
        <button
          className="bc-continue iron rounded-lg py-2.5 mt-6 font-bold"
          onClick={(e) => {
            e.stopPropagation();
            onDone();
          }}
        >
          Carry on
        </button>
      </div>
    </div>
  );
};

// Anything covering the screen (a game, the Burning, the guide, a post being written, a conversation)
// is left alone: the ceremony waits until it closes.
const isBusy = () => !!document.querySelector('.fixed.inset-0:not([data-ceremony]), [data-game-shell]');

// Watches your own badges and plays a ceremony for each one you have not yet been shown
const BadgeUnlocks = () => {
  const { user } = useAuth();
  const uid = user?.uid;
  const { levels, ready: badgesReady } = useProfileBadges(uid);
  const { rankOf, loading: questsLoading } = useQuests();
  const ready = badgesReady && !questsLoading;
  const { rank, level: rankLevel } = rankOf(uid);
  const seen = useSyncExternalStore(subscribeSeen, () => readSeen(uid));
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    const tick = () => setBusy(isBusy());
    const id = setInterval(tick, 700);
    const first = setTimeout(tick, 0);
    return () => {
      clearInterval(id);
      clearTimeout(first);
    };
  }, []);

  const earned = levels.filter((l) => l.level);

  // A device's first look: remember what is already earned without ceremony. The one exception
  // is Jentrified, which greets people from the JENfest days once.
  useEffect(() => {
    if (!uid || !ready || seen) return;
    const baseline = Object.fromEntries(earned.filter((l) => l.badge.id !== 'jentrified').map((l) => [l.badge.id, l.level]));
    writeSeen(uid, { ...baseline, rank: rankLevel });
  });

  if (!uid || !ready || !seen || busy) return null;
  const pending = earned.filter((l) => (RANK[seen[l.badge.id]] || 0) < RANK[l.level]);
  // A rank risen since last shown (devices from before ranks existed start from the first)
  if (!pending.length && rankLevel > (seen.rank || 1)) {
    return (
      <Ceremony
        key={`rank-${rankLevel}`}
        item={{ badge: { sigil: rank.sigil }, level: 'gold', kicker: `You rose to level ${rankLevel}`, current: rank }}
        onDone={() => writeSeen(uid, { ...(readSeen(uid) || {}), rank: rankLevel })}
      />
    );
  }
  if (!pending.length) return null;
  const next = pending.sort((a, b) => RANK[a.level] - RANK[b.level])[0];

  return (
    <Ceremony
      key={`${next.badge.id}-${next.level}`}
      item={next}
      onDone={() => markSeen(uid, next.badge.id, next.level)}
    />
  );
};

export default BadgeUnlocks;
