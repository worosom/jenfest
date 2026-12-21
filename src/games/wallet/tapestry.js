// The tapestry itself: panning, zooming, sharper weave streamed in as you zoom, the relics
// woven into it, and what a tap lands on. Plain DOM, so dragging and pinching never wait on React.
import { EAGLE_EYE, TAPESTRY } from './relics';

const DESIGN_W = TAPESTRY.designWidth;
const DESIGN_H = Math.round((DESIGN_W * TAPESTRY.base.height) / TAPESTRY.base.width);
const LEVELS = TAPESTRY.levels.slice().sort((a, b) => a.width - b.width);
const VERSION = `?v=${encodeURIComponent(TAPESTRY.version)}`;
const DOUBLE_TAP_MS = 300;
const DOUBLE_TAP_PX = 30;
const TAP_SLOP = 7;

// Relic proportions (height / width), for hit-testing before their pictures are on screen
const aspect = {};
export const preloadRelics = (relics) =>
  relics.forEach((r) => {
    if (aspect[r.id]) return;
    const im = new Image();
    im.onload = () => (aspect[r.id] = im.naturalHeight / im.naturalWidth);
    im.src = r.src;
  });

export const createTapestry = ({ viewport, stage, base, hires, sprites, fx }, handlers) => {
  const v = { zoom: 0.5, tx: 0, ty: 0, minZoom: 0.2, maxZoom: 2.5 * (LEVELS.at(-1).width / DESIGN_W) };
  let relics = [];
  let found = new Set();
  let beacon = null;
  let movingTimer = 0;
  let destroyed = false;

  stage.style.width = `${DESIGN_W}px`;
  stage.style.height = `${DESIGN_H}px`;

  // ---------- Where the view is ----------
  const apply = () => {
    stage.style.transform = `translate(${v.tx}px, ${v.ty}px) scale(${v.zoom})`;
    stage.style.setProperty('--z', v.zoom); // lets marks keep a steady line width on screen
    // Composite cheaply while moving, then let the browser redraw it crisp
    stage.classList.add('is-moving');
    clearTimeout(movingTimer);
    movingTimer = setTimeout(() => stage.classList.remove('is-moving'), 180);
    scheduleTiles();
  };

  const fitZoom = () =>
    Math.max(0.01, Math.min((viewport.clientWidth - 16) / DESIGN_W, (viewport.clientHeight - 16) / DESIGN_H));

  const clamp = () => {
    const vw = viewport.clientWidth;
    const vh = viewport.clientHeight;
    const sw = DESIGN_W * v.zoom;
    const sh = DESIGN_H * v.zoom;
    const pad = 60;
    v.tx = sw <= vw ? (vw - sw) / 2 : Math.min(pad, Math.max(vw - sw - pad, v.tx));
    v.ty = sh <= vh ? (vh - sh) / 2 : Math.min(pad, Math.max(vh - sh - pad, v.ty));
  };

  const fit = () => {
    const z = fitZoom();
    v.minZoom = z * 0.85;
    v.zoom = z;
    clamp();
    apply();
  };

  const zoomAt = (factor, clientX, clientY) => {
    const rect = viewport.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const z = Math.min(v.maxZoom, Math.max(v.minZoom, v.zoom * factor));
    const wx = (px - v.tx) / v.zoom;
    const wy = (py - v.ty) / v.zoom;
    v.zoom = z;
    v.tx = px - wx * z;
    v.ty = py - wy * z;
    clamp();
    apply();
  };

  const zoomBy = (factor) => {
    const r = viewport.getBoundingClientRect();
    zoomAt(factor, r.left + r.width / 2, r.top + r.height / 2);
  };

  // Glides to a point of the tapestry, given in percent, close enough to see a relic there
  const panTo = (xPct, yPct, zoomTo, exact = false) => {
    const z = Math.min(v.maxZoom, exact ? zoomTo : Math.max(v.zoom, zoomTo));
    v.zoom = z;
    v.tx = viewport.clientWidth / 2 - (xPct / 100) * DESIGN_W * z;
    v.ty = viewport.clientHeight / 2 - (yPct / 100) * DESIGN_H * z;
    clamp();
    const glide = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (glide) stage.style.transition = 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)';
    apply();
    if (glide) setTimeout(() => (stage.style.transition = ''), 470);
  };

  // ---------- Sharper weave, in tiles ----------
  // The base picture is always there; zoomed past it, tiles from the best level are laid over
  // what's in view (and a tile around it) and dropped once they scroll away.
  const tiles = new Map();
  let tileFrame = 0;
  const scheduleTiles = () => {
    cancelAnimationFrame(tileFrame);
    tileFrame = requestAnimationFrame(updateTiles);
  };
  const clearTiles = () => {
    tiles.forEach((el) => el.remove());
    tiles.clear();
  };
  const updateTiles = () => {
    if (destroyed) return;
    const dpr = window.devicePixelRatio || 1;
    const stagePx = DESIGN_W * v.zoom * dpr;
    if (stagePx <= TAPESTRY.base.width * 1.05) return clearTiles();

    let li = LEVELS.findIndex((l) => l.width >= stagePx);
    if (li < 0) li = LEVELS.length - 1;
    const level = LEVELS[li];
    const k = level.width / DESIGN_W; // level pixels per design unit
    const ts = level.tileSize;
    const x0 = -v.tx / v.zoom;
    const y0 = -v.ty / v.zoom;
    const x1 = x0 + viewport.clientWidth / v.zoom;
    const y1 = y0 + viewport.clientHeight / v.zoom;
    const c0 = Math.max(0, Math.floor((x0 * k) / ts) - 1);
    const c1 = Math.min(level.cols - 1, Math.floor((x1 * k) / ts) + 1);
    const r0 = Math.max(0, Math.floor((y0 * k) / ts) - 1);
    const r1 = Math.min(level.rows - 1, Math.floor((y1 * k) / ts) + 1);

    const wanted = new Set();
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) wanted.add(`${li}:${r}:${c}`);

    let pending = 0;
    wanted.forEach((key) => {
      if (tiles.has(key)) {
        if (!tiles.get(key).classList.contains('is-ready')) pending++;
        return;
      }
      const [, r, c] = key.split(':').map(Number);
      const img = new Image();
      img.decoding = 'async';
      img.draggable = false;
      img.alt = '';
      const w = Math.min(ts, level.width - c * ts);
      const h = Math.min(ts, level.height - r * ts);
      const pad = 0.5 / (v.zoom * dpr); // a hair of overlap hides seams between tiles
      Object.assign(img.style, {
        left: `${(c * ts) / k - pad}px`,
        top: `${(r * ts) / k - pad}px`,
        width: `${w / k + 2 * pad}px`,
        height: `${h / k + 2 * pad}px`,
        zIndex: String(li),
      });
      img.onload = () => {
        img.classList.add('is-ready');
        scheduleTiles();
      };
      img.onerror = () => img.remove();
      img.src = level.src.replace('{r}', r).replace('{c}', c) + VERSION;
      hires.appendChild(img);
      tiles.set(key, img);
      pending++;
    });

    // Tiles of another level stay until this level's have loaded, so the blur never flashes back
    tiles.forEach((el, key) => {
      if (wanted.has(key)) return;
      if (key.startsWith(`${li}:`) || pending === 0) {
        el.remove();
        tiles.delete(key);
      }
    });
  };

  // ---------- The relics ----------
  const drawRelics = () => {
    sprites.replaceChildren(
      ...relics.map((r) => {
        const el = document.createElement('div');
        el.className = `hw-relic${found.has(r.id) ? ' is-found' : ''}`;
        el.style.width = `${r.baseSize * r.scale * EAGLE_EYE}px`;
        el.style.left = `${r.x}%`;
        el.style.top = `${r.y}%`;
        el.style.transform = `translate(-50%, -50%) rotate(${r.rot}deg) scaleX(${r.flipX ? -1 : 1})`;
        const img = document.createElement('img');
        img.src = r.src;
        img.alt = '';
        img.draggable = false;
        el.appendChild(img);
        return el;
      }),
    );
  };

  const setRelics = (next, nextFound) => {
    relics = next;
    found = nextFound;
    drawRelics();
  };

  // The relic under a point of the tapestry, testing each one's turned outline.
  // `slackPx` is extra room in screen pixels: more for a finger than a mouse.
  const relicAt = (wx, wy, slackPx) => {
    const slack = slackPx / v.zoom;
    let best = null;
    let bestD = Infinity;
    for (const r of relics) {
      const w = r.baseSize * r.scale * EAGLE_EYE;
      const h = w * (aspect[r.id] || 1);
      const cx = (r.x / 100) * DESIGN_W;
      const cy = (r.y / 100) * DESIGN_H;
      const a = (-r.rot * Math.PI) / 180;
      const dx = wx - cx;
      const dy = wy - cy;
      const lx = dx * Math.cos(a) - dy * Math.sin(a);
      const ly = dx * Math.sin(a) + dy * Math.cos(a);
      if (Math.abs(lx) <= w / 2 + slack && Math.abs(ly) <= h / 2 + slack) {
        const d = Math.hypot(dx, dy);
        if (d < bestD) {
          best = r;
          bestD = d;
        }
      }
    }
    return best;
  };

  // ---------- Marks on the tapestry ----------
  const mark = (cls, xPct, yPct, ttl) => {
    const el = document.createElement('div');
    el.className = cls;
    el.style.left = `${xPct}%`;
    el.style.top = `${yPct}%`;
    fx.appendChild(el);
    if (ttl) setTimeout(() => el.remove(), ttl);
    return el;
  };
  const ringFound = (r) => mark('hw-ring-found', r.x, r.y, 900);
  const clearBeacon = () => {
    beacon?.remove();
    beacon = null;
  };
  // A hint: a wide ring around somewhere the relic is, never centred on it. The view steps
  // back if needed to show the whole ring, but never moves closer.
  const showArea = (target, size, random = Math.random) => {
    const angle = random() * Math.PI * 2;
    const dist = (size / 2) * (0.3 + 0.4 * Math.sqrt(random())); // well off centre, still well inside
    const xPct = Math.max(12, Math.min(88, target.x + ((Math.cos(angle) * dist) / DESIGN_W) * 100));
    const yPct = Math.max(8, Math.min(92, target.y + ((Math.sin(angle) * dist) / DESIGN_H) * 100));
    clearBeacon();
    beacon = mark('hw-beacon', xPct, yPct, 0);
    beacon.style.width = beacon.style.height = `${size}px`;
    const room = Math.min(viewport.clientWidth, viewport.clientHeight) * 0.9;
    panTo(xPct, yPct, Math.max(v.minZoom, Math.min(v.zoom, room / size)), true);
  };

  // ---------- Hands on the tapestry ----------
  // Taps are found from where they land, not from the event target: the viewport captures
  // the pointer, so a pointerup is always the viewport's own.
  const pointers = new Map();
  let drag = null; // { x, y, tx, ty, moved } | 'pinch'
  let pinch = { dist: 0, zoom: 1, mid: null };
  let pendingTap = null;

  const toWorld = (clientX, clientY) => {
    const rect = viewport.getBoundingClientRect();
    return { x: (clientX - rect.left - v.tx) / v.zoom, y: (clientY - rect.top - v.ty) / v.zoom };
  };

  const tap = (e) => {
    const { x: wx, y: wy } = toWorld(e.clientX, e.clientY);
    const relic = relicAt(wx, wy, e.pointerType === 'touch' ? 14 : 4);
    const now = performance.now();

    // The second tap of a double-tap zooms, instead of counting as two misses
    if (pendingTap && now - pendingTap.t < DOUBLE_TAP_MS && Math.hypot(e.clientX - pendingTap.x, e.clientY - pendingTap.y) < DOUBLE_TAP_PX) {
      clearTimeout(pendingTap.timer);
      pendingTap = null;
      if (v.zoom < fitZoom() * 2.2) zoomAt(2.1, e.clientX, e.clientY);
      else fit();
      return;
    }
    if (relic) {
      if (pendingTap) clearTimeout(pendingTap.timer);
      pendingTap = null;
      handlers.current.onRelic(relic);
      return;
    }
    if (wx < 0 || wy < 0 || wx > DESIGN_W || wy > DESIGN_H) return;
    // Held back a moment: a second tap turns it into a zoom
    if (pendingTap) clearTimeout(pendingTap.timer);
    pendingTap = {
      x: e.clientX,
      y: e.clientY,
      t: now,
      timer: setTimeout(() => {
        pendingTap = null;
        mark('hw-ring-miss', (wx / DESIGN_W) * 100, (wy / DESIGN_H) * 100, 480);
        handlers.current.onMiss();
      }, DOUBLE_TAP_MS),
    };
  };

  const onDown = (e) => {
    viewport.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = { dist: Math.hypot(b.x - a.x, b.y - a.y), zoom: v.zoom, mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
      drag = 'pinch';
      return;
    }
    drag = { x: e.clientX, y: e.clientY, tx: v.tx, ty: v.ty, moved: 0 };
    viewport.classList.add('is-panning');
  };

  const onMove = (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (drag === 'pinch') {
      if (pointers.size !== 2) return;
      const [a, b] = [...pointers.values()];
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      v.tx += mid.x - pinch.mid.x; // two fingers also pan
      v.ty += mid.y - pinch.mid.y;
      pinch.mid = mid;
      if (pinch.dist > 10) zoomAt((pinch.zoom * (Math.hypot(b.x - a.x, b.y - a.y) / pinch.dist)) / v.zoom, mid.x, mid.y);
      else {
        clamp();
        apply();
      }
      return;
    }
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
    v.tx = drag.tx + dx;
    v.ty = drag.ty + dy;
    clamp();
    apply();
  };

  const onUp = (e) => {
    pointers.delete(e.pointerId);
    viewport.classList.remove('is-panning');
    if (drag === 'pinch') {
      // Stays a pinch until every finger is up, so lifting one can't count as a tap
      if (pointers.size === 0) drag = null;
      return;
    }
    if (drag && drag.moved <= TAP_SLOP) tap(e);
    drag = null;
  };

  const onCancel = (e) => {
    pointers.delete(e.pointerId);
    if (pointers.size === 0) drag = null;
    viewport.classList.remove('is-panning');
  };

  // A mouse-wheel notch is about 1.16×; a trackpad's many small steps add up smoothly
  const onWheel = (e) => {
    e.preventDefault();
    let dy = e.deltaY;
    if (e.deltaMode === 1) dy *= 16;
    else if (e.deltaMode === 2) dy *= 400;
    const k = e.ctrlKey ? 0.01 : 0.0015; // ctrlKey: a trackpad pinch
    zoomAt(Math.exp(-Math.max(-300, Math.min(300, dy)) * k), e.clientX, e.clientY);
  };

  viewport.addEventListener('pointerdown', onDown);
  viewport.addEventListener('pointermove', onMove);
  viewport.addEventListener('pointerup', onUp);
  viewport.addEventListener('pointercancel', onCancel);
  viewport.addEventListener('wheel', onWheel, { passive: false });

  // The ledger moves between the side and the bottom; the view keeps up
  let fitted = false;
  const ro = new ResizeObserver(() => {
    if (!viewport.clientWidth || !viewport.clientHeight) return;
    if (!fitted) {
      fitted = true;
      return fit();
    }
    v.minZoom = fitZoom() * 0.85;
    v.zoom = Math.max(v.zoom, v.minZoom);
    clamp();
    apply();
  });
  ro.observe(viewport);

  base.src = TAPESTRY.base.src + VERSION;

  return {
    setRelics,
    fit,
    zoomBy,
    panTo,
    ringFound,
    showArea,
    clearBeacon,
    destroy() {
      destroyed = true;
      ro.disconnect();
      cancelAnimationFrame(tileFrame);
      clearTimeout(movingTimer);
      if (pendingTap) clearTimeout(pendingTap.timer);
      viewport.removeEventListener('pointerdown', onDown);
      viewport.removeEventListener('pointermove', onMove);
      viewport.removeEventListener('pointerup', onUp);
      viewport.removeEventListener('pointercancel', onCancel);
      viewport.removeEventListener('wheel', onWheel);
      clearTiles();
    },
  };
};
