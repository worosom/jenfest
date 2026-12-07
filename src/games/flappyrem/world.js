// FlappyRem: the Falcon's flight over the Fair Grounds, without any drawing.
// "A Falcon was seen circling low above the grounds, a full cob of corn clutched firmly
// in its claws ... It flew without haste, unbothered, as though such a thing were entirely natural."
//
// Everything is in logical pixels on a board HEIGHT tall; the width follows the screen.

export const HEIGHT = 600;
export const GROUND = 70; // height of the ground strip
export const FALCON_X = 92;
export const FALCON_R = 13; // the hit circle is a little smaller than the drawing, to be fair
export const TREE_W = 58;
export const TREES_PER_PLACE = 5;

const GRAVITY = 1500;
const FLAP = -430;
const MAX_FALL = 620;
const SPACING = 215;
const START_SPEED = 140;
const MAX_SPEED = 205;
const START_GAP = 172;
const MIN_GAP = 136;

// The places the Falcon passes over, in the order of the Chronicles' map. "fog" marks the stretch
// of the final morning, "wrapped in fog, thick and unmoving".
export const PLACES = [
  { name: 'the Highlands' },
  { name: 'the Garden' },
  { name: "Wally's White Lightning Moonshine Factory" },
  { name: 'the Barn' },
  { name: 'the Great Common House', fog: true, arrive: 'The final morning came wrapped in fog.' },
  { name: 'the Lowlands' },
  { name: 'Downtown RemFest' },
  { name: 'the shores of the Domaschk seas' },
  { name: 'the pond with the sunken ruins' },
  { name: 'beyond the Fair Grounds', arrive: 'The Falcon flew on, unbothered, as though such a thing were entirely natural.' },
];

export const createWorld = (width, random = Math.random) => ({
  width,
  random,
  phase: 'ready', // ready | flying | down
  y: HEIGHT * 0.42,
  vy: 0,
  time: 0,
  scroll: 0, // how far the ground has moved, for parallax
  speed: START_SPEED,
  gap: START_GAP,
  trees: [],
  passed: 0,
  place: 0,
  nextTreeIn: width * 0.55,
  kernels: [],
  wing: 0, // seconds since the last flap, for the wingbeat
});

export const flap = (w) => {
  if (w.phase === 'down') return w;
  w.phase = 'flying';
  w.vy = FLAP;
  w.wing = 0;
  // A kernel shaken loose with every wingbeat
  w.kernels.push({ x: FALCON_X - 2, y: w.y + 16, vx: -w.speed * 0.15, vy: 40, life: 1.2 });
  return w;
};

const spawnTree = (w) => {
  const margin = 70;
  const playable = HEIGHT - GROUND - margin * 2 - w.gap;
  const gapTop = margin + w.random() * Math.max(0, playable);
  w.trees.push({ x: w.width + TREE_W, gapTop, gapBottom: gapTop + w.gap, passed: false, lights: Math.floor(w.random() * 1000) });
};

// Circle against rectangle
const hits = (cx, cy, r, x, y, rw, rh) => {
  const nx = Math.max(x, Math.min(cx, x + rw));
  const ny = Math.max(y, Math.min(cy, y + rh));
  return (cx - nx) ** 2 + (cy - ny) ** 2 < r * r;
};

export const collides = (w) => {
  if (w.y + FALCON_R >= HEIGHT - GROUND) return true;
  return w.trees.some(
    (t) =>
      hits(FALCON_X, w.y, FALCON_R, t.x, -1000, TREE_W, t.gapTop + 1000) ||
      hits(FALCON_X, w.y, FALCON_R, t.x, t.gapBottom, TREE_W, HEIGHT),
  );
};

// Advances the flight by dt seconds. Returns what happened, for the screen to announce.
export const step = (w, dt) => {
  const events = { newPlace: null, crashed: false };
  w.time += dt;
  w.wing += dt;

  for (const k of w.kernels) {
    k.vy += GRAVITY * 0.6 * dt;
    k.x += (k.vx - (w.phase === 'flying' ? w.speed : 0)) * dt;
    k.y += k.vy * dt;
    k.life -= dt;
  }
  w.kernels = w.kernels.filter((k) => k.life > 0 && k.y < HEIGHT - GROUND);

  if (w.phase === 'ready') {
    // Circling low, waiting
    w.y = HEIGHT * 0.42 + Math.sin(w.time * 3) * 8;
    w.scroll += START_SPEED * 0.4 * dt;
    return events;
  }

  w.vy = Math.min(MAX_FALL, w.vy + GRAVITY * dt);
  w.y += w.vy * dt;
  // The sky has a ceiling: the trees reach it, so there is no going over them
  if (w.y < FALCON_R) {
    w.y = FALCON_R;
    w.vy = Math.max(0, w.vy);
  }

  if (w.phase === 'down') {
    if (w.y + FALCON_R > HEIGHT - GROUND) {
      w.y = HEIGHT - GROUND - FALCON_R;
      w.vy = 0;
    }
    return events;
  }

  const dx = w.speed * dt;
  w.scroll += dx;
  for (const t of w.trees) t.x -= dx;
  w.trees = w.trees.filter((t) => t.x > -TREE_W - 20);
  w.nextTreeIn -= dx;
  if (w.nextTreeIn <= 0) {
    spawnTree(w);
    w.nextTreeIn += SPACING;
  }

  for (const t of w.trees) {
    if (!t.passed && t.x + TREE_W < FALCON_X - FALCON_R) {
      t.passed = true;
      w.passed += 1;
      w.speed = Math.min(MAX_SPEED, w.speed + 3);
      w.gap = Math.max(MIN_GAP, w.gap - 2);
      const place = Math.min(PLACES.length - 1, Math.floor(w.passed / TREES_PER_PLACE));
      if (place !== w.place) {
        w.place = place;
        events.newPlace = place;
      }
    }
  }

  if (collides(w)) {
    w.phase = 'down';
    w.vy = Math.min(w.vy, -120);
    events.crashed = true;
  }
  return events;
};
