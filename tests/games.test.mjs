import { describe, expect, it } from 'vitest';
import { seededRandom } from '../src/games/remsweeper/logic.js';
import { FALCON_X, GROUND, HEIGHT, PLACES, TREES_PER_PLACE, TREE_W, createWorld, flap, step } from '../src/games/flappyrem/world.js';
import { deal, flip, hideUnmatched } from '../src/games/bank/logic.js';
import { CARD_BY_KEY, PAIRS } from '../src/games/bank/cards.js';

describe('FlappyRem', () => {
  it('circles in place until the first flap', () => {
    const w = createWorld(360);
    for (let i = 0; i < 120; i++) expect(step(w, 1 / 60).crashed).toBe(false);
    expect(w.trees).toHaveLength(0);
  });

  it('comes down on the ground when it never flaps again', () => {
    const w = flap(createWorld(360));
    let crashed = false;
    for (let i = 0; i < 300 && !crashed; i++) crashed = step(w, 1 / 60).crashed;
    expect(crashed).toBe(true);
    expect(w.phase).toBe('down');
  });

  it('names a new place every few trees, and never runs out of places', () => {
    const w = flap(createWorld(360, seededRandom(5)));
    const seen = [];
    for (let i = 0; i < 60 * 400; i++) {
      // Fly straight through every gap: hold the falcon at the next gap's middle
      const next = w.trees.find((t) => t.x + TREE_W > FALCON_X - 20);
      w.vy = 0;
      w.y = next ? (next.gapTop + next.gapBottom) / 2 : HEIGHT / 2;
      const e = step(w, 1 / 60);
      expect(e.crashed).toBe(false);
      if (e.newPlace !== null) seen.push(e.newPlace);
    }
    expect(w.passed).toBeGreaterThan(TREES_PER_PLACE * PLACES.length);
    expect(seen).toEqual(PLACES.map((_, i) => i).slice(1));
    expect(w.y).toBeLessThan(HEIGHT - GROUND);
  });
});

describe('The Robbed Bank', () => {
  it('deals twelve pairs, always with Joel and Darecy', () => {
    for (let s = 1; s < 50; s++) {
      const t = deal(4, seededRandom(s));
      expect(t.cards).toHaveLength(PAIRS * 2);
      const counts = {};
      t.cards.forEach((c) => (counts[c.key] = (counts[c.key] || 0) + 1));
      expect(Object.values(counts).every((n) => n === 2)).toBe(true);
      expect(counts.joel).toBe(2);
      expect(counts.darecy).toBe(2);
    }
  });

  it('matches pairs, turns misses back, and finishes when all are recovered', () => {
    let t = deal(4, seededRandom(11));
    let done = false;
    // Solve by key, as someone with perfect memory would
    for (let guard = 0; guard < 200 && !done; guard++) {
      const i = t.cards.findIndex((c) => !c.matched && !c.up);
      if (i < 0) break;
      let r = flip(t, i, seededRandom(guard));
      t = r.table;
      const key = t.cards[t.cards.findIndex((c) => c.up && !c.matched)]?.key;
      if (!key) continue; // a special matched itself? cannot happen with one card up
      const j = t.cards.findIndex((c, n) => c.key === key && !c.up && !c.matched && n !== i);
      r = flip(t, j, seededRandom(guard + 1));
      expect(r.match).toBe(key);
      t = r.table;
      done = r.done;
    }
    expect(done).toBe(true);
  });

  it('turns a miss back when a third card is turned', () => {
    let t = deal(4, seededRandom(3));
    const a = t.cards.findIndex((c) => !CARD_BY_KEY[c.key].special);
    const b = t.cards.findIndex((c) => c.key !== t.cards[a].key && !CARD_BY_KEY[c.key].special);
    t = flip(t, a).table;
    const r = flip(t, b);
    expect(r.miss).toBe(true);
    const c = r.table.cards.findIndex((x, n) => n !== a && n !== b && !CARD_BY_KEY[x.key].special);
    const r3 = flip(r.table, c);
    expect(r3.table.cards.filter((x) => x.up).length).toBe(1);
    expect(hideUnmatched(r.table).cards.some((x) => x.up)).toBe(false);
  });

  it("Joel's fortune lands on another card; Darecy swaps two others", () => {
    const t = deal(4, seededRandom(8));
    const joel = t.cards.findIndex((c) => c.key === 'joel');
    const r = flip(t, joel, seededRandom(2));
    expect(r.peek).toBeGreaterThanOrEqual(0);
    expect(r.peek).not.toBe(joel);
    const darecy = t.cards.findIndex((c) => c.key === 'darecy');
    const d = flip(t, darecy, seededRandom(4));
    expect(d.swapped).toHaveLength(2);
    expect(d.swapped).not.toContain(darecy);
    const [x, y] = d.swapped;
    expect(d.table.cards[x].key).toBe(t.cards[y].key);
  });
});

describe('Badges', async () => {
  const { levelsFor, BADGES } = await import('../src/badges/catalog.js');
  const at = (stats, id) => levelsFor(stats).find((l) => l.badge.id === id);

  it('presses wax the first time and gilds at the threshold', () => {
    expect(at({ posts: 0 }, 'posting').level).toBe(null);
    expect(at({ posts: 1 }, 'posting').level).toBe('wax');
    expect(at({ posts: 9 }, 'posting').next.name).toBe('Town Crier');
    expect(at({ posts: 10 }, 'posting').level).toBe('gold');
  });

  it('single honours go straight to gold', () => {
    expect(at({ jentrified: 1 }, 'jentrified').level).toBe('gold');
    expect(at({ jentrified: 0 }, 'jentrified').level).toBe(null);
  });

  it('games: tried is wax, completed is gold', () => {
    expect(at({ games: { flappyrem: { triedAt: 1 } } }, 'game-flappyrem').level).toBe('wax');
    expect(at({ games: { flappyrem: { triedAt: 1, completedAt: 2 } } }, 'game-flappyrem').level).toBe('gold');
  });

  it('every badge has a name for each of its marks', () => {
    for (const b of BADGES) {
      expect(b.gold?.name || b.wax?.name).toBeTruthy();
      if (b.wax) expect(b.gold.need).toBeGreaterThan(b.wax.need);
    }
  });
});
