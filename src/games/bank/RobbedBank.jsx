import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { animate } from 'animejs';
import GameShell from '../GameShell';
import { useGameRecord } from '../badges';
import { CARD_BY_KEY, DARECY, JOEL, PAIRS } from './cards';
import { deal, flip, hideUnmatched, upUnmatched } from './logic';

const MISS_MS = 950;
const PEEK_MS = 1300;
const GAP = 8;
const NOTE_SPACE = 165; // room kept under the table for the note

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Picks the layout (3, 4 or 6 across) that gives the biggest cards in the space there is
const layoutFor = (width, height) => {
  let best = { cols: 4, cardW: 0 };
  for (const cols of [3, 4, 6]) {
    const rows = (PAIRS * 2) / cols;
    const byWidth = (width - GAP * (cols - 1)) / cols;
    const byHeight = ((height - GAP * (rows - 1)) / rows) * (5 / 7);
    const cardW = Math.max(34, Math.floor(Math.min(byWidth, byHeight, 120)));
    if (cardW > best.cardW) best = { cols, cardW };
  }
  return best;
};

const BankSeal = () => (
  <span className="bank-seal gilt" aria-hidden="true">
    <span className="font-display">J</span>
  </span>
);

const Card = ({ card, index, shownUp, peeking, onFlip, disabled }) => {
  const info = CARD_BY_KEY[card.key];
  const label = shownUp ? `${info.name}, ${info.title}${card.matched ? ', recovered' : ''}` : `Face-down card ${index + 1}`;
  return (
    <button
      data-i={index}
      className={`bank-card ${shownUp ? 'is-up' : ''} ${card.matched ? 'is-matched' : ''} ${peeking ? 'is-peek' : ''}`}
      onClick={() => onFlip(index)}
      disabled={disabled}
      aria-label={label}
      aria-pressed={shownUp}
    >
      {/* Only the visible face is drawn; remounting it on each turn plays the flip */}
      <span className="bank-card-inner" key={shownUp ? 'front' : 'back'}>
        {shownUp ? (
          <span className={`bank-face bank-front vellum ${info.rare ? 'is-rare' : ''} ${info.special ? 'is-special' : ''}`}>
            <span className="bank-sigil" aria-hidden="true">
              {info.sigil}
            </span>
            <span className="bank-name font-display">{info.name}</span>
            <span className="bank-title">{info.title}</span>
          </span>
        ) : (
          <span className="bank-face bank-back dyed-cloth">
            <BankSeal />
          </span>
        )}
      </span>
    </button>
  );
};

const RobbedBank = ({ onClose }) => {
  const areaRef = useRef(null);
  const tableRef = useRef(null);
  const missTimer = useRef(null);
  const peekTimer = useRef(null);
  const pendingSwap = useRef(null);
  const [layout, setLayout] = useState({ cols: 4, cardW: 70 });
  const [table, setTable] = useState(() => deal(4));
  const [peek, setPeek] = useState(-1);
  const [note, setNote] = useState({
    head: 'The Bank has been robbed',
    body: 'All money. All cards. Gone. Turn them two at a time and recover the cards in pairs.',
  });
  const [done, setDone] = useState(false);
  const record = useGameRecord('robbedbank');

  useEffect(
    () => () => {
      clearTimeout(missTimer.current);
      clearTimeout(peekTimer.current);
    },
    [],
  );

  useLayoutEffect(() => {
    const area = areaRef.current;
    const fit = () => {
      const next = layoutFor(area.clientWidth - 24, area.clientHeight - NOTE_SPACE - 24);
      setLayout((l) => (l.cols === next.cols && l.cardW === next.cardW ? l : next));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(area);
    return () => ro.disconnect();
  }, []);

  // The table keeps its cards when the layout changes; only the number across changes
  const cols = layout.cols;
  const current = table.cols === cols ? table : { ...table, cols };

  const redeal = () => {
    clearTimeout(missTimer.current);
    clearTimeout(peekTimer.current);
    setTable(deal(cols));
    setPeek(-1);
    setDone(false);
    setNote({ head: 'The Bank has been robbed, again', body: 'No culprit named. Turn them two at a time.' });
  };

  const onFlip = (i) => {
    if (done) return;
    clearTimeout(missTimer.current);
    const result = flip(current, i);
    if (result.table === current) return;
    setTable(result.table);
    record.tried();
    const card = CARD_BY_KEY[result.table.cards[i].key];

    if (result.match) {
      const matched = CARD_BY_KEY[result.match];
      setNote({
        head: matched.name,
        body: `${matched.title[0].toUpperCase()}${matched.title.slice(1)}. ${matched.key === DARECY.key ? `${matched.line} Now he is caught, and the confusion ends.` : matched.line}`,
      });
    } else if (card.key === JOEL.key && result.peek >= 0) {
      setNote({ head: 'Joel looked at you', body: 'His fortune drifted sideways and landed on the card beside him. Look quickly.' });
    } else if (card.key === DARECY.key && result.swapped) {
      setNote({ head: 'Darecy was here', body: 'Two face-down cards changed places while you looked at him.' });
    }

    if (result.peek >= 0) {
      clearTimeout(peekTimer.current);
      setPeek(result.peek);
      peekTimer.current = setTimeout(() => setPeek(-1), PEEK_MS);
    }
    if (result.swapped) pendingSwap.current = result.swapped;
    if (result.miss) missTimer.current = setTimeout(() => setTable((t) => hideUnmatched(t)), MISS_MS);
    if (result.done) {
      setDone(true);
      record.completed();
      setNote({ head: 'The cards were recovered', body: 'No culprit was named. No resolution recorded.' });
    }
  };

  // Darecy's swap: the two cards shiver as they change places
  useLayoutEffect(() => {
    const swap = pendingSwap.current;
    pendingSwap.current = null;
    if (!swap || !tableRef.current || reducedMotion()) return;
    const els = swap.map((i) => tableRef.current.querySelector(`[data-i="${i}"]`)).filter(Boolean);
    const a = animate(els, { rotate: [0, -6, 6, -4, 4, 0], scale: [1, 0.92, 1], duration: 520, ease: 'inOutSine' });
    return () => a.complete?.();
  }, [table]);

  const twoUp = upUnmatched(current).length >= 2;

  return (
    <GameShell title="The Robbed Bank" onClose={onClose} scroll={false} toast={record.toast}>
      <div ref={areaRef} className="flex-1 min-h-0 flex flex-col items-center px-3 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <div
          ref={tableRef}
          className="bank-table"
          style={{ '--cw': `${layout.cardW}px`, gridTemplateColumns: `repeat(${cols}, var(--cw))`, gap: `${GAP}px` }}
        >
          {current.cards.map((c, i) => (
            <Card
              key={c.uid}
              card={c}
              index={i}
              shownUp={c.up || c.matched || peek === i}
              peeking={peek === i}
              onFlip={onFlip}
              disabled={c.matched || (c.up && !twoUp)}
            />
          ))}
        </div>

        <div className="vellum w-full max-w-md mt-3 rounded-sm px-4 py-3 shadow-[0_6px_14px_-4px_rgba(0,0,0,0.6)]" aria-live="polite">
          <p className="font-display text-xl leading-tight">{note.head}</p>
          <p className="mt-0.5 text-sm text-[var(--color-text-secondary)]">{note.body}</p>
          {done && (
            <button onClick={redeal} className="iron rounded-lg py-2 mt-3 font-bold text-sm">
              Deal again
            </button>
          )}
        </div>
      </div>
    </GameShell>
  );
};

export default RobbedBank;
