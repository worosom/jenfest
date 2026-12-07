import { useEffect, useState } from 'react';
import { useRemQuest } from '../hooks/useRemQuest';

// "At midnight, the Crab gathered everyone present. All currency was burned."
// Shown once to everyone, on every device, after a Questmaster burns the JENbucks.

const SEEN_KEY = 'remquest_burning_seen';

const TheBurning = () => {
  const { world, jenbucksBurned } = useRemQuest();
  const [seen, setSeen] = useState(() => localStorage.getItem(SEEN_KEY));
  const [stage, setStage] = useState(0);

  const burnedAtKey = String(world.burnedAt?.toMillis?.() || '');
  const visible = jenbucksBurned && !!burnedAtKey && seen !== burnedAtKey;

  useEffect(() => {
    if (!visible) return;
    const timers = [1200, 3400, 5600].map((ms, i) => setTimeout(() => setStage(i + 1), ms));
    return () => timers.forEach(clearTimeout);
  }, [visible]);

  if (!visible) return null;

  const close = () => {
    localStorage.setItem(SEEN_KEY, burnedAtKey);
    setSeen(burnedAtKey);
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center p-8 text-center overflow-hidden">
      <style>{`
        @keyframes remquest-burn {
          0% { transform: translateY(0) rotate(0deg) scale(1); filter: none; opacity: 1; }
          40% { filter: sepia(1) saturate(3) brightness(1.4); }
          100% { transform: translateY(-40vh) rotate(25deg) scale(0.2); filter: grayscale(1) brightness(0.3); opacity: 0; }
        }
        @keyframes remquest-flicker {
          0%, 100% { transform: scaleY(1) translateY(0); opacity: 0.9; }
          50% { transform: scaleY(1.15) translateY(-6px); opacity: 1; }
        }
        @keyframes remquest-fade-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
      `}</style>

      <div className="relative h-40 w-40 mb-8">
        {Array.from({ length: 7 }).map((_, i) => (
          <img
            key={i}
            src="/jenbucks.png"
            alt=""
            className="absolute w-14 h-14 left-1/2 top-1/2"
            style={{
              marginLeft: `${(i - 3) * 14 - 28}px`,
              marginTop: `${(i % 2) * 10 - 28}px`,
              animation: `remquest-burn 3.5s ease-in ${0.3 + i * 0.25}s forwards`,
            }}
          />
        ))}
        <div
          className="absolute bottom-0 left-1/2 -translate-x-1/2 text-7xl"
          style={{ animation: 'remquest-flicker 0.6s ease-in-out infinite' }}
        >
          🔥
        </div>
      </div>

      <div className="font-display text-[var(--color-sand-light)] space-y-4 max-w-md">
        {stage >= 1 && (
          <p className="text-xl" style={{ animation: 'remquest-fade-in 1s ease-out' }}>
            At midnight, the Crab gathered everyone present.
          </p>
        )}
        {stage >= 2 && (
          <p className="text-3xl font-bold text-[var(--color-sunset-orange)]" style={{ animation: 'remquest-fade-in 1s ease-out' }}>
            All currency was burned.
          </p>
        )}
        {stage >= 3 && (
          <div style={{ animation: 'remquest-fade-in 1.2s ease-out' }} className="space-y-6">
            <p className="text-base opacity-80 italic">
              The only currency that has ever endured is presence.
            </p>
            <button
              onClick={close}
              className="bg-[var(--color-clay)] hover:bg-[var(--color-clay-dark)] text-white font-bold py-3 px-8 rounded-lg transition-colors"
            >
              Alright then. What's next?
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default TheBurning;
