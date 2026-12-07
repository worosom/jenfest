import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { animate } from 'animejs';
import { X, Shovel, Eye, ChevronLeft } from 'lucide-react';
import { AGES, HELPS, SURVIVED_KEY } from './ages';
import {
  createBoard,
  dig,
  digAround,
  isCleared,
  joelsDrift,
  layHazards,
  lightArea,
  marksPlaced,
  toggleMark,
} from './logic';

const LONG_PRESS_MS = 420;
const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const readSurvived = () => {
  try {
    return JSON.parse(localStorage.getItem(SURVIVED_KEY) || '[]');
  } catch {
    return [];
  }
};

// The mark: an eye pressed in wax. "Eyes appearing everywhere, watching."
const EyeMark = ({ crossed = false }) => (
  <span className={`rs-mark wax-seal ${crossed ? 'rs-mark-wrong' : ''}`} aria-hidden="true">
    <svg viewBox="0 0 24 24" className="w-[62%] h-[62%]">
      <path d="M2 12c2.8-4.4 6.2-6.6 10-6.6S19.2 7.6 22 12c-2.8 4.4-6.2 6.6-10 6.6S4.8 16.4 2 12Z" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="12" r="3.2" fill="currentColor" />
      {crossed && <path d="M4 4l16 16" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />}
    </svg>
  </span>
);

const AgePicker = ({ onPick }) => {
  const [survived] = useState(readSurvived);
  return (
    <div className="mx-auto w-full max-w-md px-4 py-5">
      <p className="text-center text-[var(--color-text-secondary)] italic mb-5">
        Someting lies beneath the Fair Grounds. Choose the Age you will walk in.
      </p>
      <ol className="space-y-3">
        {AGES.map((age) => {
          const help = age.help ? HELPS[age.help] : null;
          return (
            <li key={age.id}>
              <button
                onClick={() => onPick(age)}
                className="vellum w-full text-left rounded-sm px-4 py-3 shadow-[0_6px_14px_-4px_rgba(0,0,0,0.6)] flex gap-3 items-start active:translate-y-px"
              >
                <span className="font-bold text-xl tracking-wide leading-none text-[var(--color-clay)] min-w-9 flex-shrink-0 text-center pt-1.5">
                  {age.numeral}
                </span>
                <span className="flex-1 min-w-0">
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-display text-xl leading-tight">{age.name}</span>
                    {survived.includes(age.id) && (
                      <span className="gilt text-xs font-bold rounded-full px-2 py-0.5 flex-shrink-0">Survived</span>
                    )}
                  </span>
                  <span className="block text-sm text-[var(--color-text-secondary)] mt-1">{age.tagline}</span>
                  <span className="block text-sm mt-1.5">
                    <span aria-hidden="true">{age.hazard.glyph}</span> {age.hazards} {age.hazard.many} under {age.cols} by{' '}
                    {age.rows} ground
                  </span>
                  {help && <span className="block text-sm text-[var(--color-text-light)] mt-1">{help.note}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <div className="mt-6 text-sm text-[var(--color-text-secondary)] space-y-2">
        <p>
          Dig to open ground. A number tells you how many hazards touch that tile, along its sides and corners.
        </p>
        <p>
          Mark a tile you suspect with an eye: press and hold it, or switch to Mark. Dig an opened number whose eyes
          are all placed, and the rest of its neighbours open.
        </p>
        <p className="italic">There is no timer and no score. You do not have to win.</p>
      </div>
    </div>
  );
};

const Game = ({ age, onLeave }) => {
  const { cols, rows, hazards } = age;
  const [board, setBoard] = useState(() => createBoard(cols, rows));
  const [laid, setLaid] = useState(false);
  const [state, setState] = useState('playing'); // playing | lost | won
  const [mode, setMode] = useState('dig');
  const [aiming, setAiming] = useState(false);
  const [helpUsed, setHelpUsed] = useState(false);
  const [lit, setLit] = useState(() => new Set());
  const [note, setNote] = useState(age.intro);
  const [focus, setFocus] = useState(0);
  const [round, setRound] = useState(0);

  const boardRef = useRef(null);
  const pendingAnim = useRef(null);
  const press = useRef({ timer: null, fired: false });
  const litTimer = useRef(null);

  const help = age.help ? HELPS[age.help] : null;
  const openHazards = board.filter((c) => c.hazard && c.open).length;
  const unmarked = hazards - marksPlaced(board) - openHazards;
  const hazardLabel = age.hazard.short || age.hazard.many;

  useEffect(() => () => clearTimeout(litTimer.current), []);

  const restart = () => {
    setBoard(createBoard(cols, rows));
    setLaid(false);
    setState('playing');
    setMode('dig');
    setAiming(false);
    setHelpUsed(false);
    setLit(new Set());
    setNote(age.intro);
    setRound((r) => r + 1);
  };

  const finish = useCallback(
    (next, outcome, origin) => {
      if (outcome === 'won') {
        // Every remaining hazard gets its eye
        const sealed = next.map((c) => (c.hazard && !c.open ? { ...c, marked: true } : c));
        setBoard(sealed);
        const survived = readSurvived();
        if (!survived.includes(age.id)) localStorage.setItem(SURVIVED_KEY, JSON.stringify([...survived, age.id]));
        pendingAnim.current = { kind: 'won', origin, indices: sealed.map((c, i) => (c.hazard ? i : -1)).filter((i) => i >= 0) };
      } else {
        setBoard(next);
        pendingAnim.current = { kind: 'lost', origin, indices: next.map((c, i) => (c.hazard && !c.marked ? i : -1)).filter((i) => i >= 0) };
      }
      setState(outcome);
      setAiming(false);
    },
    [age.id],
  );

  // After a dig, settle what happened: Wally's refill, a loss, a clearing, or nothing yet
  const settle = (result, origin, hazardIndex = origin) => {
    let next = result.board;
    if (result.hitHazard) {
      if (age.help === 'wally' && !helpUsed) {
        setHelpUsed(true);
        setNote(HELPS.wally.used);
        pendingAnim.current = { kind: 'open', origin, indices: result.opened };
        if (isCleared(next)) return finish(next, 'won', origin);
        setBoard(next);
        return;
      }
      return finish(next, 'lost', hazardIndex);
    }
    pendingAnim.current = { kind: 'open', origin, indices: result.opened };
    if (isCleared(next)) return finish(next, 'won', origin);
    setBoard(next);
  };

  const digAt = (i) => {
    let current = board;
    if (!laid) {
      current = layHazards(board, cols, rows, hazards, i);
      setLaid(true);
      setNote(age.help ? `${help.note}` : 'Read the numbers. Mark what you suspect.');
    }
    const cell = current[i];
    if (cell.open) {
      const result = digAround(current, cols, rows, i);
      if (!result.opened.length && !result.hitHazard) return;
      return settle(result, i, result.hazardIndex);
    }
    settle(dig(current, cols, rows, i), i);
  };

  const markAt = (i) => {
    if (board[i].open) return;
    setBoard(toggleMark(board, i));
    if (navigator.vibrate) navigator.vibrate(12);
  };

  const helpAt = (i) => {
    setAiming(false);
    setHelpUsed(true);
    if (age.help === 'glowstick') {
      setLit(new Set(lightArea(i, cols, rows)));
      setNote('Light streaked through the darkness, and then it was gone.');
      clearTimeout(litTimer.current);
      litTimer.current = setTimeout(() => setLit(new Set()), 1800);
      return;
    }
    if (age.help === 'joel') {
      const target = joelsDrift(board, cols, rows, i);
      if (target < 0) return;
      if (board[target].hazard) {
        setBoard(toggleMark(board, target));
        setNote(`Joel's fortune drifted sideways and attached itself to the tile standing too close. It spoke of a ${age.hazard.one}. That tile now bears an eye.`);
        pendingAnim.current = { kind: 'won', origin: target, indices: [target] };
      } else {
        setNote("Joel's fortune drifted sideways and attached itself to the tile standing too close. That tile was safe, so it opened.");
        settle(dig(board, cols, rows, target), target);
      }
    }
  };

  const act = (i, asMark = false) => {
    if (state !== 'playing') return;
    setFocus(i);
    if (aiming) return helpAt(i);
    if (asMark || mode === 'mark') {
      if (board[i].open) return digAt(i); // marking an opened number still digs around it
      return markAt(i);
    }
    if (board[i].marked) return;
    digAt(i);
  };

  // Press and hold to mark
  const onPointerDown = (i) => (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    press.current.fired = false;
    clearTimeout(press.current.timer);
    press.current.timer = setTimeout(() => {
      press.current.fired = true;
      if (state === 'playing' && !aiming && !board[i].open) markAt(i);
    }, LONG_PRESS_MS);
  };
  const cancelPress = () => clearTimeout(press.current.timer);
  const onClick = (i) => () => {
    cancelPress();
    if (press.current.fired) {
      press.current.fired = false;
      return;
    }
    act(i);
  };
  const onContextMenu = (i) => (e) => {
    e.preventDefault();
    if (press.current.fired) return;
    if (state === 'playing' && !aiming) markAt(i);
  };

  // Arrow keys move between tiles; Enter or Space acts; M marks
  const onKeyDown = (e) => {
    const x = focus % cols;
    const y = Math.floor(focus / cols);
    let next = null;
    if (e.key === 'ArrowRight') next = y * cols + Math.min(cols - 1, x + 1);
    if (e.key === 'ArrowLeft') next = y * cols + Math.max(0, x - 1);
    if (e.key === 'ArrowDown') next = Math.min(rows - 1, y + 1) * cols + x;
    if (e.key === 'ArrowUp') next = Math.max(0, y - 1) * cols + x;
    if (next !== null) {
      e.preventDefault();
      setFocus(next);
      boardRef.current?.querySelector(`[data-i="${next}"]`)?.focus();
      return;
    }
    if (e.key === 'm' || e.key === 'M' || e.key === 'f' || e.key === 'F') {
      e.preventDefault();
      act(focus, true);
    }
  };

  // One motion per action, spreading outward from where you dug
  useLayoutEffect(() => {
    const job = pendingAnim.current;
    pendingAnim.current = null;
    const root = boardRef.current;
    if (!job || !root || reducedMotion()) return;
    const ox = job.origin % cols;
    const oy = Math.floor(job.origin / cols);
    const dist = (i) => Math.hypot((i % cols) - ox, Math.floor(i / cols) - oy);
    const faces = job.indices.map((i) => root.querySelector(`[data-i="${i}"] .rs-face`)).filter(Boolean);
    if (!faces.length) return;
    const delayOf = (el, step, cap) => Math.min(cap, dist(Number(el.parentElement.dataset.i)) * step);
    const animations = [];
    if (job.kind === 'open') {
      animations.push(animate(faces, { opacity: [0, 1], scale: [0.6, 1], duration: 260, ease: 'outQuad', delay: (el) => delayOf(el, 28, 420) }));
    } else if (job.kind === 'lost') {
      animations.push(animate(faces, { opacity: [0, 1], scale: [0, 1.25, 1], duration: 420, ease: 'outBack(1.6)', delay: (el) => delayOf(el, 70, 1400) }));
      animations.push(animate(root, { translateX: [0, -6, 6, -4, 4, 0], duration: 380, ease: 'inOutSine' }));
    } else if (job.kind === 'won') {
      animations.push(animate(faces, { scale: [1.6, 1], opacity: [0, 1], duration: 360, ease: 'outQuad', delay: (el) => delayOf(el, 55, 1100) }));
    }
    return () => animations.forEach((a) => a.complete?.());
  }, [board, cols]);

  const cellLabel = (c, i) => {
    const where = `Row ${Math.floor(i / cols) + 1}, column ${(i % cols) + 1}`;
    if (c.open && c.hazard) return `${where}: ${age.hazard.one}`;
    if (c.open) return `${where}: ${c.near ? `${c.near} near` : 'clear'}`;
    if (c.marked) return `${where}: marked`;
    return `${where}: covered`;
  };

  const ended = state !== 'playing';
  const lines = state === 'won' ? age.won : state === 'lost' ? age.lost : null;

  return (
    <div className="flex flex-col items-center px-3 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
      {/* The plate shows how many are still unmarked; the switch shows what a tap does */}
      <div className="w-full max-w-md flex items-center justify-between gap-2 mb-3">
        <button onClick={onLeave} className="hit flex items-center gap-1 text-sm text-[var(--color-text-secondary)] underline-offset-2 hover:underline">
          <ChevronLeft size={16} /> Ages
        </button>
        <div className="brass rounded px-3 py-1 text-sm font-bold whitespace-nowrap" aria-live="polite">
          <span aria-hidden="true">{age.hazard.glyph}</span> {Math.max(0, unmarked)} {hazardLabel} unmarked
        </div>
      </div>

      <h2 className="font-display text-2xl text-center mb-3 leading-tight">
        <span className="font-body font-bold text-xl tracking-wide text-[var(--color-text-light)] mr-2 align-[0.1em]">{age.numeral}</span>
        {age.name}
      </h2>

      <div
        ref={boardRef}
        key={round}
        role="grid"
        aria-label={`${age.name}: ${cols} by ${rows} ground`}
        onKeyDown={onKeyDown}
        className={`rs-board ${state === 'lost' ? 'rs-board-lost' : ''} ${state === 'won' ? 'rs-board-won' : ''}`}
        style={{ '--cols': cols, '--rows': rows }}
      >
        {board.map((c, i) => {
          const isLit = lit.has(i) && !c.open;
          const showHazard = c.open ? c.hazard : (ended && c.hazard && !c.marked) || (isLit && c.hazard);
          const showNumber = (c.open || isLit) && !c.hazard && c.near > 0;
          const wrongMark = state === 'lost' && c.marked && !c.hazard;
          const covered = !c.open && !showHazard && !(isLit && !c.hazard);
          return (
            <button
              key={i}
              data-i={i}
              role="gridcell"
              tabIndex={i === focus ? 0 : -1}
              aria-label={cellLabel(c, i)}
              onPointerDown={onPointerDown(i)}
              onPointerUp={cancelPress}
              onPointerLeave={cancelPress}
              onPointerCancel={cancelPress}
              onClick={onClick(i)}
              onContextMenu={onContextMenu(i)}
              className={[
                'rs-cell',
                covered ? 'rs-tile' : 'rs-ground',
                c.open && c.hazard ? 'rs-struck' : '',
                isLit ? 'rs-lit' : '',
                aiming && !c.open ? 'rs-aim' : '',
              ].join(' ')}
              style={covered ? { '--grain': `${(i * 37) % 280}px ${(i * 61) % 280}px` } : undefined}
            >
              <span className="rs-face" data-n={showNumber ? c.near : undefined}>
                {c.marked && !c.open && !(ended && state === 'lost' && !c.hazard) && <EyeMark />}
                {wrongMark && <EyeMark crossed />}
                {showHazard && !c.marked && <span aria-hidden="true">{age.hazard.glyph}</span>}
                {showNumber && c.near}
              </span>
            </button>
          );
        })}
      </div>

      {!ended && (
        <div className="w-full max-w-md mt-3 flex items-stretch gap-2">
          <div className="flex rounded-lg overflow-hidden flex-shrink-0" role="radiogroup" aria-label="What a tap does">
            {[
              { id: 'dig', label: 'Dig', icon: <Shovel size={16} /> },
              { id: 'mark', label: 'Mark', icon: <Eye size={16} /> },
            ].map((m) => (
              <button
                key={m.id}
                role="radio"
                aria-checked={mode === m.id}
                onClick={() => {
                  setMode(m.id);
                  setAiming(false);
                }}
                className={`${mode === m.id && !aiming ? 'brass' : 'iron'} flex items-center gap-1.5 py-2 text-sm font-bold`}
                style={{ paddingLeft: '0.9rem', paddingRight: '0.9rem' }}
              >
                {m.icon}
                {m.label}
              </button>
            ))}
          </div>
          {help && age.help !== 'wally' && (
            <button
              disabled={helpUsed || !laid}
              onClick={() => {
                setAiming((a) => !a);
                if (!aiming) setNote(help.aim);
              }}
              className={`${aiming ? 'brass' : 'iron'} flex-1 min-w-0 rounded-lg py-2 text-sm font-bold disabled:opacity-50 truncate`}
            >
              {helpUsed ? 'Used' : aiming ? 'Choose a tile' : help.label}
            </button>
          )}
        </div>
      )}

      <div className="vellum w-full max-w-md mt-3 rounded-sm px-4 py-3 shadow-[0_6px_14px_-4px_rgba(0,0,0,0.6)]" aria-live="polite">
        {lines ? (
          <>
            <p className="font-display text-xl leading-snug">{lines[0]}</p>
            <p className="mt-1 text-[var(--color-text-secondary)]">{lines[1]}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button onClick={restart} className="iron rounded-lg py-2 font-bold text-sm">
                {state === 'lost' ? 'Alright then. What’s next?' : 'Walk it again'}
              </button>
              <button onClick={onLeave} className="hit text-sm text-[var(--color-clay)] font-bold underline-offset-2 hover:underline px-2">
                Choose another Age
              </button>
            </div>
          </>
        ) : (
          <p className="text-sm text-[var(--color-text-secondary)]">{note}</p>
        )}
      </div>
    </div>
  );
};

const RemSweeper = ({ onClose }) => {
  const [age, setAge] = useState(null);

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
    <div role="dialog" aria-modal="true" aria-label="RemSweeper" className="fixed inset-0 z-[90] cloth-ground on-cloth text-[var(--color-text-primary)] flex flex-col">
      <header className="wood flex items-center justify-between gap-3 px-4 pt-[calc(0.6rem+env(safe-area-inset-top))] pb-2.5 shadow-[0_3px_8px_rgba(0,0,0,0.55)]">
        <h1 className="font-display text-[1.6rem] leading-none gilt-text">RemSweeper</h1>
        <button onClick={onClose} aria-label="Close RemSweeper" className="iron rounded-full p-2" style={{ paddingLeft: '0.5rem', paddingRight: '0.5rem' }}>
          <X size={20} />
        </button>
      </header>
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
        {age ? <Game key={age.id} age={age} onLeave={() => setAge(null)} /> : <AgePicker onPick={setAge} />}
      </div>
    </div>
  );
};

export default RemSweeper;
