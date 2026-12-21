import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Maximize, Minus, Plus, Volume2, VolumeX } from 'lucide-react';
import GameShell from '../GameShell';
import { useGameRecord } from '../badges';
import { hide, RELICS } from './relics';
import { createTapestry, preloadRelics } from './tapestry';
import { sounds } from './sounds';

// Where Is Hunter's Wallet? Hunter's Wallet and six relics of RemFest are woven into the
// Chronicles tapestry, in Eagle Eye: every one of them small. Pan, zoom, and tap what you spot.

const SOUND_KEY = 'remquest_wallet_sound';
const CLOSE_LOOK = 1.35; // how near a recovered relic brings the tapestry
const HINT_AREA = 620; // across the hint's ring, in tapestry units: well over a third of its width
const NOTE_MS = 4200;
const WELCOME = "Find Hunter's Wallet and six RemFest relics. Pinch or double-tap to look closer, drag to look around.";

// Iron plates for a lone icon: square, without the room kept for words
const SQUARE = { paddingLeft: '0.5rem', paddingRight: '0.5rem' };

const clock = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

const HuntersWallet = ({ onClose }) => {
  const viewRef = useRef(null);
  const stageRef = useRef(null);
  const baseRef = useRef(null);
  const tilesRef = useRef(null);
  const relicsRef = useRef(null);
  const fxRef = useRef(null);
  const tapestry = useRef(null);
  const noteTimer = useRef(null);
  const winTimer = useRef(null);

  const [relics, setRelics] = useState(() => hide(false));
  const [found, setFound] = useState(() => new Set());
  const [misses, setMisses] = useState(0);
  const [hints, setHints] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [started, setStarted] = useState(false);
  const [won, setWon] = useState(false);
  const [selected, setSelected] = useState('wallet');
  const [note, setNote] = useState({ text: WELCOME, key: 0 });
  const [sound, setSound] = useState(() => localStorage.getItem(SOUND_KEY) !== 'off');
  const record = useGameRecord('hunterswallet');

  const say = useCallback((text, ms = NOTE_MS) => {
    setNote({ text, key: Date.now() });
    clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(() => setNote(null), ms);
  }, []);

  const play = (name, ...args) => sound && sounds[name](...args);

  const begin = () => {
    setStarted(true);
    record.tried();
  };

  // What a tap on the tapestry finds. Kept current after every render for the tapestry to call.
  const handlers = useRef(null);
  const latest = {
    onRelic(relic) {
      if (found.has(relic.id)) return say(`Already recovered: ${relic.name}.`, 2400);
      begin();
      const next = new Set(found).add(relic.id);
      setFound(next);
      tapestry.current.clearBeacon();
      tapestry.current.ringFound(relic);
      play('found', relic.primary);
      say(`Found ${relic.name}! ${relic.lore}`);
      if (next.size === relics.length) {
        winTimer.current = setTimeout(() => {
          setWon(true);
          play('victory');
          record.completed();
        }, 550);
      }
    },
    onMiss() {
      begin();
      setMisses((m) => m + 1);
      play('miss');
    },
  };
  useLayoutEffect(() => {
    handlers.current = latest;
  });

  useLayoutEffect(() => {
    preloadRelics(RELICS);
    tapestry.current = createTapestry(
      {
        viewport: viewRef.current,
        stage: stageRef.current,
        base: baseRef.current,
        hires: tilesRef.current,
        sprites: relicsRef.current,
        fx: fxRef.current,
      },
      handlers,
    );
    noteTimer.current = setTimeout(() => setNote(null), 5200);
    return () => {
      tapestry.current.destroy();
      clearTimeout(noteTimer.current);
      clearTimeout(winTimer.current);
    };
  }, []);

  useEffect(() => tapestry.current.setRelics(relics, found), [relics, found]);

  // The clock runs from the first tap until everything is recovered
  useEffect(() => {
    if (!started || won) return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [started, won]);

  const hint = () => {
    const target = relics.find((r) => r.id === selected && !found.has(r.id)) || relics.find((r) => !found.has(r.id));
    if (!target) return say('Every relic is already recovered.');
    begin();
    setHints((h) => h + 1);
    play('hint');
    // Which part of the tapestry to search, and no more: the relic is somewhere in a wide ring
    tapestry.current.showArea(target, HINT_AREA);
    say(`${target.name} is somewhere in the ring.`, 4200);
  };

  const hideAgain = () => {
    clearTimeout(winTimer.current);
    tapestry.current.clearBeacon();
    setRelics(hide(true));
    setFound(new Set());
    setMisses(0);
    setHints(0);
    setSeconds(0);
    setStarted(false);
    setWon(false);
    setSelected('wallet');
    tapestry.current.fit();
    say('All seven relics are hidden in new places.');
  };

  const choose = (relic) => {
    setSelected(relic.id);
    if (found.has(relic.id)) {
      say(`${relic.name}: ${relic.lore}`);
      tapestry.current.panTo(relic.x, relic.y, CLOSE_LOOK * 1.07);
    } else {
      say(`${relic.name}: ${relic.clue}`, 5500);
    }
  };

  const toggleSound = () => {
    localStorage.setItem(SOUND_KEY, sound ? 'off' : 'on');
    setSound(!sound);
  };

  const keys = useRef(null);
  useLayoutEffect(() => {
    keys.current = { hint };
  });
  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      const k = e.key.toLowerCase();
      if (k === 'h') keys.current.hint();
      else if (k === '+' || k === '=') tapestry.current.zoomBy(1.25);
      else if (k === '-') tapestry.current.zoomBy(1 / 1.25);
      else if (k === '0') tapestry.current.fit();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const taps = found.size + misses;

  return (
    <GameShell title="Hunter's Wallet" onClose={onClose} scroll={false} toast={record.toast}>
      <div className="relative flex-1 min-h-0 flex flex-col min-[820px]:flex-row">
        <div className="flex-1 min-h-0 min-w-0 flex flex-col">
          {/* What's been found, the clock, and the tools */}
          <div className="flex items-center gap-2 px-3 py-2">
            <div className="brass rounded px-2.5 py-1 text-sm font-bold whitespace-nowrap tabular-nums" aria-live="polite">
              {found.size} of {relics.length} found
            </div>
            <div className="text-sm text-[var(--color-text-secondary)] tabular-nums whitespace-nowrap">
              <span aria-label="Time">{clock(seconds)}</span>
              <span className="hidden min-[400px]:inline">, {misses} {misses === 1 ? 'miss' : 'misses'}</span>
            </div>
            <div className="ml-auto flex items-center gap-1.5">
              <button onClick={hint} className="iron rounded-lg py-1.5 text-sm font-bold" title="Hint (H)">
                Hint
              </button>
              <button onClick={toggleSound} className="iron rounded-lg p-2" style={SQUARE} aria-label={sound ? 'Sound off' : 'Sound on'} aria-pressed={sound}>
                {sound ? <Volume2 size={16} /> : <VolumeX size={16} />}
              </button>
            </div>
          </div>

          {/* The tapestry */}
          <div className="relative flex-1 min-h-0">
            <div ref={viewRef} className="hw-view absolute inset-0" aria-label="The Chronicles tapestry: drag to look around, pinch or double-tap to zoom, tap a relic when you spot it">
              <div ref={stageRef} className="hw-stage">
                <canvas ref={baseRef} />
                <div ref={tilesRef} className="hw-layer hw-tiles" />
                <div ref={relicsRef} className="hw-layer hw-relics" />
                <div ref={fxRef} className="hw-layer hw-fx" />
              </div>
            </div>

            <div className="absolute top-3 inset-x-3 flex justify-center pointer-events-none" aria-live="polite">
              {note && (
                <p key={note.key} className="hw-note vellum rounded-sm px-4 py-2 text-center text-[0.95rem] leading-snug max-w-md shadow-[0_8px_18px_-4px_rgba(0,0,0,0.7)]">
                  {note.text}
                </p>
              )}
            </div>

            <div className="absolute left-3 bottom-3 flex flex-col gap-1.5">
              <button onClick={() => tapestry.current.zoomBy(1.3)} className="iron rounded-lg p-2" style={SQUARE} aria-label="Zoom in" title="Zoom in (+)">
                <Plus size={18} />
              </button>
              <button onClick={() => tapestry.current.zoomBy(1 / 1.3)} className="iron rounded-lg p-2" style={SQUARE} aria-label="Zoom out" title="Zoom out (−)">
                <Minus size={18} />
              </button>
              <button onClick={() => tapestry.current.fit()} className="iron rounded-lg p-2" style={SQUARE} aria-label="See the whole tapestry" title="See the whole tapestry (0)">
                <Maximize size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* What to find */}
        <aside className="wood flex-shrink-0 min-[820px]:w-72 shadow-[0_-3px_8px_rgba(0,0,0,0.45)] min-[820px]:shadow-[-3px_0_8px_rgba(0,0,0,0.45)] pb-[env(safe-area-inset-bottom)] min-[820px]:overflow-y-auto">
          <h2 className="font-heading text-lg leading-tight px-3 pt-2 pb-0.5 gilt-text">Can you find</h2>
          <ul className="flex gap-2 overflow-x-auto px-3 pt-1 pb-3 snap-x scroll-px-3 min-[820px]:flex-col min-[820px]:overflow-x-visible">
            {relics.map((r) => {
              const got = found.has(r.id);
              return (
                <li key={r.id} className="snap-start flex-shrink-0 w-44 min-[820px]:w-auto">
                  <button
                    onClick={() => choose(r)}
                    className={`hw-chip vellum w-full h-full text-left rounded-sm pl-1.5 pr-2.5 py-1.5 flex items-center gap-2 ${got ? 'is-found' : ''} ${selected === r.id ? 'is-chosen' : ''}`}
                    aria-label={`${r.name}${got ? ', recovered' : ''}: ${got ? 'show where it was' : 'read its clue'}`}
                  >
                    <span className="relative w-11 h-11 flex-shrink-0">
                      <img src={r.src} alt="" className="w-full h-full object-contain" draggable="false" />
                      {got && (
                        <span className="pressed absolute -right-1.5 -bottom-1 wax-seal badge-seal badge-seal-sm !w-5 !h-5 !text-[0.6rem]" aria-hidden="true">
                          ✓
                        </span>
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className={`block font-bold text-sm leading-tight ${got ? 'line-through decoration-[var(--color-sunset-red)]/70' : ''}`}>{r.name}</span>
                      <span className="block text-xs text-[var(--color-text-light)] mt-0.5">
                        {got ? 'Recovered' : r.primary ? 'The one that matters' : 'Tap for a clue'}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* Under the header, so the game can still be closed from here */}
        {won && (
          <div className="absolute inset-0 z-30 grid place-items-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-labelledby="hw-won">
            <div className="hw-won vellum flourished rounded-sm max-w-sm w-full px-6 py-6 text-center shadow-[0_24px_60px_rgba(0,0,0,0.8)]">
              <h2 id="hw-won" className="font-display text-3xl leading-tight">Hunter's Wallet Recovered!</h2>
              <p className="italic text-[var(--color-text-secondary)] mt-2 text-balance">
                “Time will tell who you choose to be{'\u00a0'}— and today, you chose eagle eyes.”
              </p>
              <dl className="grid grid-cols-3 gap-2 mt-5">
                {[
                  ['Time', clock(seconds)],
                  ['Accuracy', `${taps ? Math.round((found.size / taps) * 100) : 100}%`],
                  ['Hints', hints],
                ].map(([label, value]) => (
                  <div key={label} className="flex flex-col-reverse">
                    <dt className="text-xs text-[var(--color-text-light)]">{label}</dt>
                    <dd className="font-bold text-xl tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-6 flex flex-col gap-2 items-center">
                <button onClick={hideAgain} className="iron rounded-lg py-2.5 font-bold w-full">
                  Hide them again
                </button>
                <div className="flex gap-5">
                  <button onClick={() => setWon(false)} className="hit text-sm text-[var(--color-clay)] font-bold underline-offset-2 hover:underline">
                    Look at the tapestry
                  </button>
                  <button onClick={onClose} className="hit text-sm text-[var(--color-clay)] font-bold underline-offset-2 hover:underline">
                    Back to the feed
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

    </GameShell>
  );
};

export default HuntersWallet;
