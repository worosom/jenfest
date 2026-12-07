import { useEffect } from 'react';
import { X } from 'lucide-react';

// The frame every RemQuest game opens in: woad cloth, a wooden header with the gilded name,
// and an iron close button. Escape closes it, and the page underneath stops scrolling.
const GameShell = ({ title, onClose, children, scroll = true }) => {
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
      className="fixed inset-0 z-[90] cloth-ground on-cloth text-[var(--color-text-primary)] flex flex-col"
    >
      <header className="wood flex items-center justify-between gap-3 px-4 pt-[calc(0.6rem+env(safe-area-inset-top))] pb-2.5 shadow-[0_3px_8px_rgba(0,0,0,0.55)] relative z-10">
        <h1 className="font-display text-[1.3rem] min-[380px]:text-[1.6rem] leading-none gilt-text whitespace-nowrap truncate min-w-0">{title}</h1>
        <button
          onClick={onClose}
          aria-label={`Close ${title}`}
          className="iron rounded-full p-2"
          style={{ paddingLeft: '0.5rem', paddingRight: '0.5rem' }}
        >
          <X size={20} />
        </button>
      </header>
      <div className={`flex-1 min-h-0 ${scroll ? 'overflow-y-auto overscroll-contain' : 'overflow-hidden flex flex-col'}`}>
        {children}
      </div>
    </div>
  );
};

export default GameShell;
