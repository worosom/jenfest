import { useEffect, useRef, useState } from 'react';
import { animate, createScope, createTimeline, splitText, stagger, utils } from 'animejs';
import { useRemQuest } from '../hooks/useRemQuest';

// "At midnight, the Crab gathered everyone present. All currency was burned."
// Shown once to everyone, on every device, after a Questmaster burns the JENbucks.
//
// One orchestrated scene on an anime.js timeline. Every element is in the DOM from the
// first frame and only transform, opacity, filter and colour change, so nothing reflows
// and nothing jumps. Tap anywhere to skip to the end.

const SEEN_KEY = 'remquest_burning_seen';
const COINS = 9;
const EMBERS = 26;
const SMOKE = 5;

// Where each coin starts (scattered around the screen) and where it lands on the pyre.
// Fixed at module load so React re-renders never move them.
const coinStarts = Array.from({ length: COINS }, (_, i) => {
  const angle = (i / COINS) * Math.PI * 2 + 0.4;
  const radius = 190 + (i % 3) * 40;
  return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius * 0.8 - 60, rotate: (i % 2 ? 1 : -1) * (120 + i * 25) };
});
const coinPile = Array.from({ length: COINS }, (_, i) => ({
  x: (i - (COINS - 1) / 2) * 10 + ((i * 37) % 11) - 5,
  y: -Math.abs(i - (COINS - 1) / 2) * -2 - (i % 3) * 7,
  rotate: ((i * 53) % 40) - 20,
}));

// A teardrop flame, drawn once and layered three times
const FLAME_PATH = 'M50 0 C 62 30, 94 46, 90 78 C 87 100, 68 114, 50 114 C 32 114, 13 100, 10 78 C 6 46, 38 30, 50 0 Z';
const FLAMES = [
  { id: 'outer', w: 150, h: 170, stops: ['#ffb347', '#e0491b', '#7a1205'], opacity: 0.9 },
  { id: 'mid', w: 110, h: 130, stops: ['#ffe08a', '#ff8a1e', '#c73a10'], opacity: 0.95 },
  { id: 'core', w: 64, h: 82, stops: ['#fffbe8', '#ffe27a', '#ffb02e'], opacity: 1 },
];

const TheBurning = () => {
  const { world, jenbucksBurned } = useRemQuest();
  const [seen, setSeen] = useState(() => localStorage.getItem(SEEN_KEY));
  const [finished, setFinished] = useState(false);
  const root = useRef(null);
  const timeline = useRef(null);
  const startLoops = useRef(() => {});

  const burnedAtKey = String(world.burnedAt?.toMillis?.() || '');
  const visible = jenbucksBurned && !!burnedAtKey && seen !== burnedAtKey;

  useEffect(() => {
    if (!visible) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const loops = [];
    const splits = [];

    const scope = createScope({ root }).add(() => {
      // Text, split so it can be revealed word by word and letter by letter
      const line1 = splitText('.burn-line-1', { words: true });
      const line2 = splitText('.burn-line-2', { chars: true });
      splits.push(line1, line2);

      // Opening state, set before the first paint of the animation
      utils.set('.burn-veil', { opacity: 1 });
      utils.set('.burn-coin', {
        x: (_, i) => coinStarts[i].x,
        y: (_, i) => coinStarts[i].y,
        rotate: (_, i) => coinStarts[i].rotate,
        scale: 0.6,
        opacity: 0,
      });
      utils.set('.burn-fire', { scale: 0, opacity: 0 });
      utils.set('.burn-logs', { opacity: 0, y: 12 });
      utils.set('.burn-glow', { opacity: 0, scale: 0.5 });
      utils.set('.burn-ember', { opacity: 0 });
      utils.set('.burn-smoke', { opacity: 0 });
      utils.set(line1.words, { opacity: 0, y: 14, filter: 'blur(6px)' });
      utils.set(line2.chars, { opacity: 0, y: 22, scale: 1.7, color: '#fff6d6' });
      utils.set('.burn-quote', { opacity: 0, filter: 'blur(4px)' });
      utils.set('.burn-continue', { opacity: 0, y: 16 });

      // The living parts of the fire loop on their own, out of step with each other
      let looping = false;
      startLoops.current = () => {
        if (looping || reduceMotion) return;
        looping = true;
        loops.push(
          animate('.burn-flame', {
            scaleY: () => [1, utils.random(1.08, 1.2, 2)],
            scaleX: () => [1, utils.random(0.88, 0.96, 2)],
            skewX: () => [0, utils.random(-4, 4)],
            duration: () => utils.random(160, 320),
            alternate: true,
            loop: true,
            ease: 'inOutSine',
          }),
          animate('.burn-glow-pulse', {
            opacity: [0.75, 1],
            scale: [0.97, 1.04],
            duration: 900,
            alternate: true,
            loop: true,
            ease: 'inOutSine',
          }),
          animate('.burn-ember', {
            x: () => [utils.random(-34, 34), utils.random(-90, 90)],
            y: () => [0, -utils.random(150, 290)],
            scale: () => [utils.random(0.6, 1.3, 2), 0],
            opacity: [{ to: 1, duration: 200 }, { to: 0, ease: 'inQuad' }],
            duration: () => utils.random(1600, 2800),
            delay: () => utils.random(0, 1800),
            loop: true,
            ease: 'outSine',
          }),
        );
      };
      const startSmoke = () => {
        if (reduceMotion) return;
        loops.push(
          animate('.burn-smoke', {
            y: [0, -240],
            x: () => [utils.random(-20, 20), utils.random(-110, 110)],
            scale: () => [utils.random(0.4, 0.7, 2), utils.random(1.8, 2.8, 2)],
            opacity: [{ to: 0.28, duration: 1100, ease: 'outQuad' }, { to: 0, ease: 'inSine' }],
            duration: () => utils.random(4200, 5600),
            delay: stagger(700),
            loop: true,
            ease: 'outQuad',
          }),
        );
      };

      // The scene, in milliseconds from the start
      const tl = createTimeline({
        defaults: { ease: 'outCubic' },
        onComplete: () => setFinished(true),
      });
      timeline.current = tl;

      tl
        // Darkness falls
        .add('.burn-veil', { opacity: [0, 1], duration: 500, ease: 'outQuad' }, 0)
        .add('.burn-logs', { opacity: 1, y: 0, duration: 700 }, 200)

        // The coins drift in from every direction and settle on the pyre
        .add('.burn-coin', {
          x: (_, i) => coinPile[i].x,
          y: (_, i) => coinPile[i].y,
          rotate: (_, i) => coinPile[i].rotate,
          scale: 1,
          opacity: { to: 1, duration: 500, ease: 'outQuad' },
          duration: 1700,
          delay: stagger(70, { from: 'random', seed: 7 }),
          ease: 'inOutCubic',
        }, 250)

        // "At midnight, the Crab gathered everyone present."
        .add(line1.words, {
          opacity: 1,
          y: 0,
          filter: 'blur(0px)',
          duration: 900,
          delay: stagger(85),
          ease: 'outQuart',
        }, 1500)

        // Ignition
        .call(() => startLoops.current(), 2450)
        .add('.burn-fire', { opacity: 1, scale: 1, duration: 1100, ease: 'outBack(1.4)' }, 2450)
        .add('.burn-glow', { opacity: 1, scale: 1, duration: 1400, ease: 'outQuad' }, 2450)

        // The coins catch: they heat, curl, and lift away as ash
        .add('.burn-coin', {
          filter: ['brightness(1) sepia(0) saturate(1)', 'brightness(1.7) sepia(1) saturate(3.2)'],
          duration: 900,
          delay: stagger(110, { from: 'center' }),
          ease: 'inQuad',
        }, 2800)
        .add('.burn-coin', {
          filter: 'brightness(0.15) sepia(0.4) saturate(0.6)',
          y: (_, i) => coinPile[i].y - utils.random(140, 220),
          x: (_, i) => coinPile[i].x + utils.random(-50, 50),
          rotate: (_, i) => coinPile[i].rotate + utils.random(-160, 160),
          scaleX: 0.15,
          scaleY: 0.5,
          opacity: { to: 0, duration: 700, delay: 500, ease: 'inQuad' },
          duration: 1300,
          delay: stagger(120, { from: 'center', jitter: 60, seed: 3 }),
          ease: 'inCubic',
        }, 3700)

        // The flare, as the last coin goes
        .add('.burn-fire', { scale: [1, 1.28, 1], duration: 900, ease: 'inOutSine' }, 4700)
        .add('.burn-glow', { scale: [1, 1.45, 1.1], duration: 1100, ease: 'inOutSine' }, 4700)

        // "All currency was burned." Each letter catches like a spark and cools to gold
        .add(line2.chars, {
          opacity: { to: 1, duration: 250, ease: 'outQuad' },
          y: 0,
          scale: 1,
          color: '#d9a93f',
          duration: 1100,
          delay: stagger(42),
          ease: 'outExpo',
        }, 4850)

        // "The only currency that has ever endured is presence."
        .add('.burn-quote', { opacity: 0.85, filter: 'blur(0px)', duration: 1400, ease: 'outQuad' }, 6500)

        // The fire settles to embers; smoke rises
        .call(startSmoke, 7000)
        .add('.burn-fire', { scale: 0.55, duration: 2600, ease: 'inOutQuad' }, 7300)
        .add('.burn-glow', { opacity: 0.45, scale: 0.85, duration: 2600, ease: 'inOutQuad' }, 7300)

        .add('.burn-continue', { opacity: 1, y: 0, duration: 800, ease: 'outBack(1.2)' }, 7900);

      if (reduceMotion) {
        tl.seek(tl.duration);
      }
    });

    return () => {
      loops.forEach((animation) => animation.revert());
      splits.forEach((split) => split.revert());
      scope.revert();
      timeline.current = null;
    };
  }, [visible]);

  if (!visible) return null;

  const skipToEnd = () => {
    const tl = timeline.current;
    if (!tl || finished) return;
    startLoops.current();
    tl.seek(tl.duration);
  };

  const close = (event) => {
    event.stopPropagation();
    localStorage.setItem(SEEN_KEY, burnedAtKey);
    setSeen(burnedAtKey);
  };

  return (
    <div
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-label="The Burning"
      onClick={skipToEnd}
      className="fixed inset-0 z-[100] overflow-hidden select-none"
    >
      <div className="burn-veil absolute inset-0 bg-[#060403]" style={{ opacity: 0 }} />

      <div className="relative h-full flex flex-col items-center justify-center px-6 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
        {/* The pyre */}
        <div className="relative w-[300px] h-[260px] flex-shrink-0" aria-hidden="true">
          <div className="burn-glow absolute left-1/2 bottom-6 w-[560px] h-[560px] -ml-[280px] -mb-[250px] pointer-events-none">
            <div
              className="burn-glow-pulse w-full h-full rounded-full"
              style={{ background: 'radial-gradient(circle, rgba(255,160,60,0.55) 0%, rgba(214,80,20,0.22) 35%, transparent 65%)' }}
            />
          </div>

          {Array.from({ length: SMOKE }).map((_, i) => (
            <div
              key={`smoke-${i}`}
              className="burn-smoke absolute left-1/2 bottom-28 w-20 h-28 -ml-10 rounded-full pointer-events-none"
              style={{ background: 'radial-gradient(ellipse, rgba(120,110,100,0.9), transparent 70%)', filter: 'blur(10px)', opacity: 0 }}
            />
          ))}

          <div className="burn-logs absolute left-1/2 bottom-6 -ml-[70px] w-[140px] h-6" style={{ opacity: 0 }}>
            <div className="absolute inset-x-0 top-1 h-4 rounded-full rotate-[10deg] bg-gradient-to-b from-[#5a3b22] to-[#2a180c] shadow-[0_2px_4px_rgba(0,0,0,0.8)]" />
            <div className="absolute inset-x-0 top-1 h-4 rounded-full -rotate-[10deg] bg-gradient-to-b from-[#6b4a2c] to-[#2a180c] shadow-[0_2px_4px_rgba(0,0,0,0.8)]" />
          </div>

          <div className="burn-fire absolute left-1/2 bottom-10 w-0 h-0" style={{ opacity: 0, transformOrigin: '50% 100%' }}>
            {FLAMES.map((flame) => (
              <div
                key={flame.id}
                className="burn-flame absolute bottom-0"
                style={{
                  width: flame.w,
                  height: flame.h,
                  marginLeft: -flame.w / 2,
                  transformOrigin: '50% 100%',
                  opacity: flame.opacity,
                  mixBlendMode: 'screen',
                }}
              >
                <svg viewBox="0 0 100 114" width="100%" height="100%">
                  <defs>
                    <radialGradient id={`burn-${flame.id}`} cx="50%" cy="78%" r="70%">
                      <stop offset="0%" stopColor={flame.stops[0]} />
                      <stop offset="55%" stopColor={flame.stops[1]} />
                      <stop offset="100%" stopColor={flame.stops[2]} stopOpacity="0" />
                    </radialGradient>
                  </defs>
                  <path d={FLAME_PATH} fill={`url(#burn-${flame.id})`} />
                </svg>
              </div>
            ))}
          </div>

          {Array.from({ length: COINS }).map((_, i) => (
            <img
              key={`coin-${i}`}
              src="/jenbucks.png"
              alt=""
              className="burn-coin absolute left-1/2 bottom-12 w-12 h-12 -ml-6"
              style={{ opacity: 0 }}
            />
          ))}

          {Array.from({ length: EMBERS }).map((_, i) => (
            <span
              key={`ember-${i}`}
              className="burn-ember absolute left-1/2 bottom-16 w-1.5 h-1.5 rounded-full"
              style={{
                opacity: 0,
                background: i % 3 ? '#ffb347' : '#fff1b0',
                boxShadow: '0 0 6px 2px rgba(255,140,40,0.8)',
              }}
            />
          ))}
        </div>

        {/* The words. All lines take their space from the start, so nothing moves when they appear */}
        <div className="relative max-w-md text-center space-y-4 mt-4">
          <p className="burn-line-1 font-display text-2xl leading-snug text-[#f1e5c9]">
            At midnight, the Crab gathered everyone present.
          </p>
          <p
            className="burn-line-2 font-display text-4xl leading-tight"
            style={{ textShadow: '0 0 18px rgba(255,140,40,0.55), 0 0 2px rgba(0,0,0,0.9)' }}
          >
            All currency was burned.
          </p>
          <p className="burn-quote italic text-lg text-[#ddcca8]" style={{ opacity: 0 }}>
            The only currency that has ever endured is presence.
          </p>
          <div className="pt-4 min-h-[3.5rem]">
            <button
              onClick={close}
              className="burn-continue iron font-bold py-3 rounded-md text-lg"
              style={{ opacity: 0 }}
            >
              Alright then. What's next?
            </button>
          </div>
        </div>

        <p className="absolute bottom-[calc(1rem+env(safe-area-inset-bottom))] inset-x-0 text-center text-xs text-[#8a7d6a]" aria-hidden={finished}>
          {finished ? '' : 'Tap to skip'}
        </p>
      </div>
    </div>
  );
};

export default TheBurning;
