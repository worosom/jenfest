import { useCallback, useEffect, useRef, useState } from 'react';
import { animate } from 'animejs';
import GameShell from '../GameShell';
import { useGameRecord } from '../badges';
import { FALCON_X, GROUND, HEIGHT, PLACES, TREE_W, createWorld, flap, step } from './world';

const FURTHEST_KEY = 'flappyrem_furthest';
const MIN_W = 300;
const MAX_W = 640;

const readFurthest = () => {
  const n = Number(localStorage.getItem(FURTHEST_KEY));
  return Number.isFinite(n) && n > 0 ? Math.min(n, PLACES.length - 1) : 0;
};

// Fixed scenery, so every flight passes the same stars and hills
const STARS = Array.from({ length: 70 }, (_, i) => ({
  x: (i * 197.3) % 1000,
  y: ((i * 83.7) % 330) + 8,
  r: i % 7 === 0 ? 1.6 : 0.9,
  tw: (i * 1.7) % 6.28,
}));
const TENT_DYES = ['#9b2d20', '#2e3f61', '#a8842f', '#3a5029', '#6b4c33', '#4b2a5c'];

const loadImage = (src) => {
  const img = new Image();
  img.src = src;
  return img;
};

// ---------- Drawing ----------

const drawSky = (ctx, w, width) => {
  const g = ctx.createLinearGradient(0, 0, 0, HEIGHT - GROUND);
  g.addColorStop(0, '#0a1124');
  g.addColorStop(0.7, '#1f2b45');
  g.addColorStop(1, '#3a4563');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, HEIGHT);

  for (const s of STARS) {
    const x = (((s.x - w.scroll * 0.04) % 1000) + 1000) % 1000;
    if (x > width) continue;
    ctx.globalAlpha = 0.45 + 0.4 * Math.sin(w.time * 1.6 + s.tw);
    ctx.fillStyle = '#f4e8c8';
    ctx.beginPath();
    ctx.arc(x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
};

const hillLine = (x, base, amp, f) =>
  base - amp * (0.55 * Math.sin(x * f) + 0.3 * Math.sin(x * f * 2.3 + 1.3) + 0.15 * Math.sin(x * f * 5.1 + 0.4));

const drawHills = (ctx, w, width) => {
  const layers = [
    { speed: 0.12, base: HEIGHT - GROUND - 70, amp: 55, f: 0.006, color: '#18213a' },
    { speed: 0.3, base: HEIGHT - GROUND - 18, amp: 34, f: 0.011, color: '#152016' },
  ];
  layers.forEach((l, li) => {
    const off = w.scroll * l.speed;
    ctx.fillStyle = l.color;
    ctx.beginPath();
    ctx.moveTo(0, HEIGHT);
    for (let x = 0; x <= width + 8; x += 8) ctx.lineTo(x, hillLine(x + off, l.base, l.amp, l.f));
    ctx.lineTo(width, HEIGHT);
    ctx.closePath();
    ctx.fill();
    // "Stars seemed to fall from the sky and rest upon the ground": lights among the near trees
    if (li === 1) {
      for (let i = 0; i < 40; i++) {
        const wx = i * 61 - (off % 61);
        if (wx < -4 || wx > width + 4) continue;
        const seed = Math.floor((off + wx) / 61);
        if (seed % 3 === 0) continue;
        const y = hillLine(wx + off, l.base, l.amp, l.f) + 6 + (seed % 4) * 5;
        ctx.globalAlpha = 0.5 + 0.35 * Math.sin(w.time * 2 + seed);
        ctx.fillStyle = '#f2c46a';
        ctx.beginPath();
        ctx.arc(wx, y, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  });
};

const drawGround = (ctx, w, width) => {
  const top = HEIGHT - GROUND;
  ctx.fillStyle = '#241810';
  ctx.fillRect(0, top, width, GROUND);
  ctx.fillStyle = '#3a5029';
  ctx.fillRect(0, top, width, 7);
  // Tents along the ground, in faction dyes
  const off = w.scroll;
  for (let i = -1; i < width / 90 + 2; i++) {
    const n = Math.floor(off / 90) + i;
    const x = n * 90 - off + ((n * 37) % 40);
    const h = 22 + ((n * 13) % 12);
    ctx.fillStyle = TENT_DYES[((n % TENT_DYES.length) + TENT_DYES.length) % TENT_DYES.length];
    ctx.beginPath();
    ctx.moveTo(x, top + 34);
    ctx.lineTo(x + 18, top + 34 - h);
    ctx.lineTo(x + 36, top + 34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.moveTo(x + 18, top + 34 - h);
    ctx.lineTo(x + 36, top + 34);
    ctx.lineTo(x + 22, top + 34);
    ctx.closePath();
    ctx.fill();
  }
  // Grass tufts
  ctx.strokeStyle = '#4f6b3a';
  ctx.lineWidth = 2;
  for (let x = -(off % 23); x < width; x += 23) {
    ctx.beginPath();
    ctx.moveTo(x, top + 6);
    ctx.lineTo(x + 3, top);
    ctx.moveTo(x + 5, top + 6);
    ctx.lineTo(x + 7, top + 1);
    ctx.stroke();
  }
};

const foliage = (ctx, cx, cy, dir) => {
  const blobs = [
    [0, 0, 26],
    [-20, dir * 6, 18],
    [21, dir * 5, 19],
    [-8, dir * -14, 17],
    [12, dir * -12, 18],
  ];
  ctx.fillStyle = '#25381c';
  for (const [dx, dy, r] of blobs) {
    ctx.beginPath();
    ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#3a5029';
  for (const [dx, dy, r] of blobs) {
    ctx.beginPath();
    ctx.arc(cx + dx - 3, cy + dy - 4, r * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
};

const drawTree = (ctx, t, w, woodPattern) => {
  const draw = (y, h) => {
    if (woodPattern) {
      woodPattern.setTransform?.(new DOMMatrix([0.35, 0, 0, 0.35, t.x, 0]));
      ctx.fillStyle = woodPattern;
    } else {
      ctx.fillStyle = '#4a3322';
    }
    ctx.fillRect(t.x, y, TREE_W, h);
    // Rounded shading so the trunk reads as a trunk
    const g = ctx.createLinearGradient(t.x, 0, t.x + TREE_W, 0);
    g.addColorStop(0, 'rgba(0,0,0,0.45)');
    g.addColorStop(0.3, 'rgba(255,220,170,0.12)');
    g.addColorStop(0.45, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = g;
    ctx.fillRect(t.x, y, TREE_W, h);
    // Moonlight along the edge, so the trunk stands out from the night
    ctx.fillStyle = 'rgba(190, 205, 235, 0.22)';
    ctx.fillRect(t.x + 2, y, 3, h);
  };
  draw(-10, t.gapTop + 10);
  draw(t.gapBottom, HEIGHT - GROUND - t.gapBottom);
  foliage(ctx, t.x + TREE_W / 2, t.gapTop - 6, -1);
  foliage(ctx, t.x + TREE_W / 2, t.gapBottom + 8, 1);

  // "Lights appeared in the trees": a string wound round each trunk
  const lights = (from, to) => {
    for (let y = from, i = 0; y < to; y += 17, i++) {
      const x = t.x + 8 + ((i * 7 + t.lights) % 5) * ((TREE_W - 16) / 4);
      const on = 0.6 + 0.4 * Math.sin(w.time * 3 + i + t.lights);
      ctx.globalAlpha = 0.25 * on;
      ctx.fillStyle = '#f6c45e';
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = on;
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };
  lights(Math.max(10, t.gapTop - 200), t.gapTop - 30);
  lights(t.gapBottom + 34, HEIGHT - GROUND - 6);
};

const drawFalcon = (ctx, w) => {
  const tilt = w.phase === 'ready' ? Math.sin(w.time * 3) * 0.08 : Math.max(-0.45, Math.min(1.1, w.vy / 700));
  // Wings sweep down on a flap, then glide back up
  const beat = w.phase === 'ready' ? (Math.sin(w.time * 9) + 1) / 2 : w.wing < 0.12 ? w.wing / 0.12 : Math.max(0, 1 - (w.wing - 0.12) * 3);
  ctx.save();
  ctx.translate(FALCON_X, w.y);
  ctx.rotate(tilt);

  // The corn, clutched firmly in its claws
  ctx.save();
  ctx.translate(1, 15);
  ctx.rotate(-0.15);
  ctx.fillStyle = '#5f7a32';
  ctx.beginPath();
  ctx.ellipse(-12, 0, 7, 4, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e0b43c';
  ctx.beginPath();
  ctx.ellipse(0, 0, 12, 4.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f3d56f';
  for (let k = -8; k <= 8; k += 4) {
    ctx.beginPath();
    ctx.arc(k, -1.5, 1.3, 0, Math.PI * 2);
    ctx.arc(k + 2, 1.5, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = '#c99a2e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-3, 7);
  ctx.lineTo(-2, 13);
  ctx.moveTo(4, 7);
  ctx.lineTo(5, 13);
  ctx.stroke();

  // Tail
  ctx.fillStyle = '#3b2919';
  ctx.beginPath();
  ctx.moveTo(-13, -1);
  ctx.lineTo(-28, -7);
  ctx.lineTo(-27, 6);
  ctx.closePath();
  ctx.fill();
  // Body and breast
  ctx.fillStyle = '#7a5634';
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d6bb8e';
  ctx.beginPath();
  ctx.ellipse(3, 4, 10, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head, eye and beak
  ctx.fillStyle = '#4e3520';
  ctx.beginPath();
  ctx.arc(13, -5, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4e8c8';
  ctx.beginPath();
  ctx.arc(15.5, -6.5, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#120c07';
  ctx.beginPath();
  ctx.arc(16, -6.5, 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a93f';
  ctx.beginPath();
  ctx.moveTo(19.5, -7);
  ctx.lineTo(27, -3.5);
  ctx.lineTo(19.5, -1.5);
  ctx.closePath();
  ctx.fill();
  // Wing
  const tipY = -26 + beat * 40;
  ctx.fillStyle = '#5c3f25';
  ctx.beginPath();
  ctx.moveTo(6, -4);
  ctx.quadraticCurveTo(-4, tipY * 0.6, -16, tipY);
  ctx.quadraticCurveTo(-10, tipY * 0.3, -9, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Loose kernels
  ctx.fillStyle = '#f3d56f';
  for (const k of w.kernels) {
    ctx.globalAlpha = Math.min(1, k.life * 2);
    ctx.beginPath();
    ctx.arc(k.x, k.y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
};

const drawFog = (ctx, amount, width, time) => {
  if (amount <= 0.01) return;
  const g = ctx.createLinearGradient(FALCON_X + 30, 0, width, 0);
  g.addColorStop(0, `rgba(205, 205, 196, ${0.08 * amount})`);
  g.addColorStop(0.45, `rgba(205, 205, 196, ${0.7 * amount})`);
  g.addColorStop(1, `rgba(215, 215, 206, ${0.92 * amount})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, HEIGHT);
  // Drifting banks
  ctx.fillStyle = `rgba(220, 220, 212, ${0.18 * amount})`;
  for (let i = 0; i < 5; i++) {
    const x = ((i * 160 - time * 18) % (width + 200)) + width * 0.25;
    ctx.beginPath();
    ctx.ellipse(x, 120 + i * 95, 140, 38, 0, 0, Math.PI * 2);
    ctx.fill();
  }
};

// ---------- Screen ----------

const FlappyRem = ({ onClose }) => {
  const areaRef = useRef(null);
  const canvasRef = useRef(null);
  const worldRef = useRef(null);
  const sizeRef = useRef({ width: 360, scale: 1 });
  const fogRef = useRef(0);
  const bannerRef = useRef(null);
  const downAtRef = useRef(0);
  const [phase, setPhase] = useState('ready');
  const [place, setPlace] = useState(0);
  const [announce, setAnnounce] = useState(null);
  const [furthest, setFurthest] = useState(readFurthest);
  const record = useGameRecord('flappyrem');
  // The flight loop is set up once, so it reaches the latest record through a ref
  const recordRef = useRef(record);
  useEffect(() => {
    recordRef.current = record;
  });

  const start = useCallback(() => {
    worldRef.current = createWorld(sizeRef.current.width);
    fogRef.current = 0;
    setPhase('ready');
    setPlace(0);
    setAnnounce(null);
  }, []);

  const tap = useCallback(() => {
    const w = worldRef.current;
    if (!w) return;
    if (w.phase === 'down') {
      if (performance.now() - downAtRef.current > 600) start();
      return;
    }
    if (w.phase === 'ready') {
      setPhase('flying');
      recordRef.current.tried();
    }
    flap(w);
  }, [start]);

  // Size the canvas to the space, keeping the board HEIGHT tall
  useEffect(() => {
    const area = areaRef.current;
    const canvas = canvasRef.current;
    const fit = () => {
      const { clientWidth: cw, clientHeight: ch } = area;
      const scale = ch / HEIGHT;
      const width = Math.max(MIN_W, Math.min(MAX_W, cw / scale));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.style.width = `${width * scale}px`;
      canvas.style.height = `${ch}px`;
      canvas.width = Math.round(width * scale * dpr);
      canvas.height = Math.round(ch * dpr);
      sizeRef.current = { width, scale: scale * dpr };
      if (worldRef.current) worldRef.current.width = width;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(area);
    return () => ro.disconnect();
  }, []);

  // The flight itself
  useEffect(() => {
    if (!worldRef.current) worldRef.current = createWorld(sizeRef.current.width);
    const ctx = canvasRef.current.getContext('2d');
    const wood = loadImage('/textures/wood.webp');
    let woodPattern = null;
    wood.onload = () => {
      woodPattern = ctx.createPattern(wood, 'repeat');
    };
    let raf = 0;
    let last = performance.now();
    const frame = (now) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      const w = worldRef.current;
      const events = step(w, dt);
      if (events.newPlace !== null) {
        setPlace(events.newPlace);
        setAnnounce({ key: now, place: events.newPlace });
        if (events.newPlace === PLACES.length - 1) recordRef.current.completed();
      }
      if (events.crashed) {
        downAtRef.current = now;
        setPhase('down');
        setFurthest((f) => {
          const best = Math.max(f, w.place);
          localStorage.setItem(FURTHEST_KEY, String(best));
          return best;
        });
        if (navigator.vibrate) navigator.vibrate(30);
      }
      const fogTarget = PLACES[w.place].fog && w.phase !== 'ready' ? 1 : 0;
      fogRef.current += (fogTarget - fogRef.current) * Math.min(1, dt * 1.2);

      const { width, scale } = sizeRef.current;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      drawSky(ctx, w, width);
      drawHills(ctx, w, width);
      for (const t of w.trees) drawTree(ctx, t, w, woodPattern);
      drawGround(ctx, w, width);
      drawFalcon(ctx, w);
      drawFog(ctx, fogRef.current, width, w.time);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Space or the up arrow flaps
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === ' ' || e.key === 'ArrowUp') {
        e.preventDefault();
        tap();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tap]);

  // Each new place is called out on a ribbon
  useEffect(() => {
    const el = bannerRef.current;
    if (!announce || !el) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      el.style.opacity = 1;
      const t = setTimeout(() => (el.style.opacity = 0), 2400);
      return () => clearTimeout(t);
    }
    const a = animate(el, {
      keyframes: [
        { opacity: [0, 1], translateY: [-14, 0], duration: 380, ease: 'outBack(1.4)' },
        { opacity: 0, translateY: -8, duration: 420, delay: 2000, ease: 'inQuad' },
      ],
    });
    return () => a.revert();
  }, [announce]);

  const here = PLACES[place];
  const shown = announce ? PLACES[announce.place] : null;

  return (
    <GameShell title="FlappyRem" onClose={onClose} scroll={false} toast={record.toast}>
      <div
        ref={areaRef}
        className="relative flex-1 min-h-0 flex justify-center overflow-hidden bg-[#0a1124] select-none touch-none"
        onPointerDown={(e) => {
          if (e.button !== undefined && e.button !== 0) return;
          tap();
        }}
        aria-label="Tap to flap"
      >
        <canvas ref={canvasRef} className="block" aria-hidden="true" />

        {phase === 'flying' && (
          <div className="absolute bottom-[calc(1rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 brass rounded px-3 py-1 text-sm font-bold whitespace-nowrap max-w-[92%] truncate" aria-live="polite">
            Over {here.name}
          </div>
        )}

        {shown && (
          <div ref={bannerRef} key={announce.key} className="absolute top-16 inset-x-0 flex flex-col items-center gap-2 pointer-events-none opacity-0 px-4">
            <span className="ribbon text-xl text-center">{shown.name.replace(/^the /, 'The ')}</span>
            {shown.arrive && <span className="text-center text-sm italic max-w-xs">{shown.arrive}</span>}
          </div>
        )}

        {phase === 'ready' && (
          <div className="absolute inset-x-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] flex justify-center pointer-events-none">
            <div className="vellum nailed rounded-sm px-5 pt-7 pb-4 max-w-sm text-center shadow-[0_6px_14px_-4px_rgba(0,0,0,0.6)]">
              <p className="font-display text-2xl leading-tight">The Falcon circles low</p>
              <p className="mt-2 text-[var(--color-text-secondary)]">
                Tap to flap. Carry the corn between the trees and over the Fair Grounds, as far as it will go.
              </p>
              {furthest > 0 && (
                <p className="mt-2 text-sm text-[var(--color-text-light)]">Furthest flown: over {PLACES[furthest].name}.</p>
              )}
            </div>
          </div>
        )}

        {phase === 'down' && (
          <div className="absolute inset-x-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] flex justify-center">
            <div
              className="vellum nailed rounded-sm px-5 pt-7 pb-4 max-w-sm w-full text-center shadow-[0_6px_14px_-4px_rgba(0,0,0,0.6)]"
              onPointerDown={(e) => e.stopPropagation()}
            >
              <p className="font-display text-2xl leading-tight">The Falcon came down over {here.name}</p>
              <p className="mt-2 text-[var(--color-text-secondary)]">Those who saw it took comfort, for no ill omen carries corn.</p>
              {furthest > 0 && (
                <p className="mt-1 text-sm text-[var(--color-text-light)]">Furthest flown: over {PLACES[furthest].name}.</p>
              )}
              <button onClick={start} className="iron rounded-lg py-2.5 mt-3 font-bold">
                Fly again
              </button>
            </div>
          </div>
        )}
      </div>
    </GameShell>
  );
};

export default FlappyRem;
