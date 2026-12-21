import { useEffect, useRef } from 'react';
import { createScope, createTimeline, stagger, utils } from 'animejs';
import { X } from 'lucide-react';

// The frame every RemQuest game opens in: woad cloth, a wooden header with the gilded name,
// and an iron close button. Escape closes it, and the page underneath stops scrolling.
const TOAST_SPARKS = 8;

const GameToast = ({ toast }) => {
  const root = useRef(null);
  const gold = toast.kind === 'completed';

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const scope = createScope({ root }).add(() => {
      utils.set('.gt-card', { opacity: 0, y: -16, scale: 0.94 });
      utils.set('.gt-seal', { y: -40, rotate: -30, scale: 0.6 });
      utils.set('.gt-spark', { opacity: 0, x: 0, y: 0 });
      utils.set('.gt-line', { opacity: 0, x: 10 });
      createTimeline({ defaults: { ease: 'outCubic' } })
        .add('.gt-card', { opacity: 1, y: 0, scale: 1, duration: 380, ease: 'outBack(1.4)' }, 0)
        .add('.gt-seal', { y: 0, rotate: 0, scale: 1, duration: 360, ease: 'inQuad' }, 120)
        .add('.gt-seal', { scaleX: [1, 1.25, 0.95, 1], scaleY: [1, 0.75, 1.05, 1], duration: 420 }, 480)
        .add(
          '.gt-spark',
          {
            opacity: [1, 0],
            x: (_, i) => Math.cos((i / TOAST_SPARKS) * Math.PI * 2) * utils.random(18, 32),
            y: (_, i) => Math.sin((i / TOAST_SPARKS) * Math.PI * 2) * utils.random(18, 32),
            duration: 600,
            ease: 'outExpo',
          },
          480,
        )
        .add('.gt-line', { opacity: 1, x: 0, duration: 420, delay: stagger(90) }, 520)
        // and away again, upward
        .add('.gt-card', { opacity: 0, y: -12, duration: 420, ease: 'inQuad' }, 3200);
    });
    return () => scope.revert();
  }, []);

  return (
    <div ref={root}>
      <div className="gt-card vellum rounded-sm shadow-[0_8px_18px_-4px_rgba(0,0,0,0.7)] flex items-center gap-3 pl-2 pr-4 py-2 max-w-sm">
        <span className="relative grid place-items-center">
          {Array.from({ length: TOAST_SPARKS }, (_, i) => (
            <span key={i} className={`gt-spark bc-spark ${gold ? 'is-gold' : ''}`} aria-hidden="true" />
          ))}
          <span className={`gt-seal badge-seal ${gold ? 'gilt' : 'wax-seal'}`} aria-hidden="true">
            {toast.sigil}
          </span>
        </span>
        <span className="min-w-0">
          <span className="gt-line block text-xs text-[var(--color-text-light)]">{gold ? 'Gold leaf earned' : 'Badge earned'}</span>
          <span className="gt-line block font-display text-lg leading-tight">{toast.name}</span>
        </span>
      </div>
    </div>
  );
};

const GameShell = ({ title, onClose, children, scroll = true, toast = null }) => {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      data-game-shell
      className="fixed inset-0 z-[90] cloth-ground on-cloth text-[var(--color-text-primary)] flex flex-col"
    >
      <header className="wood flex items-center justify-between gap-3 px-4 pt-[calc(0.6rem+env(safe-area-inset-top))] pb-2.5 shadow-[0_3px_8px_rgba(0,0,0,0.55)] relative z-10">
        {/* Room above and to the left for the blackletter swashes, which truncate would otherwise cut off */}
        <h1 className="font-display text-[1.3rem] min-[380px]:text-[1.6rem] leading-none gilt-text whitespace-nowrap truncate min-w-0 py-2 -my-2 pl-1.5 -ml-1.5 pr-1">{title}</h1>
        <button
          onClick={onClose}
          aria-label={`Close ${title}`}
          className="iron rounded-full p-2"
          style={{ paddingLeft: '0.5rem', paddingRight: '0.5rem' }}
        >
          <X size={20} />
        </button>
      </header>
      {/* A badge earned: a small seal is pressed under the header, without stopping play */}
      <div className="absolute top-[calc(3.6rem+env(safe-area-inset-top))] inset-x-0 z-20 flex justify-center pointer-events-none px-3" aria-live="polite">
        {toast && <GameToast key={toast.key} toast={toast} />}
      </div>
      <div className={`flex-1 min-h-0 ${scroll ? 'overflow-y-auto overscroll-contain' : 'overflow-hidden flex flex-col'}`}>
        {children}
      </div>
    </div>
  );
};

export default GameShell;
