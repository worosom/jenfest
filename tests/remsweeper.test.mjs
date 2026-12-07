import { describe, expect, it } from 'vitest';
import {
  createBoard, dig, digAround, isCleared, joelsDrift, layHazards, neighbours, seededRandom, toggleMark,
} from '../src/games/remsweeper/logic.js';
import { AGES } from '../src/games/remsweeper/ages.js';

describe('RemSweeper board', () => {
  it('counts neighbours at corners, edges and middles', () => {
    expect(neighbours(0, 8, 8)).toHaveLength(3);
    expect(neighbours(3, 8, 8)).toHaveLength(5);
    expect(neighbours(9, 8, 8)).toHaveLength(8);
  });

  it('never lays a hazard on or around the first dig, in every Age', () => {
    for (const age of AGES) {
      for (let seed = 1; seed <= 200; seed++) {
        const first = (seed * 7) % (age.cols * age.rows);
        const b = layHazards(createBoard(age.cols, age.rows), age.cols, age.rows, age.hazards, first, seededRandom(seed));
        expect(b.filter((c) => c.hazard)).toHaveLength(age.hazards);
        for (const i of [first, ...neighbours(first, age.cols, age.rows)]) expect(b[i].hazard).toBe(false);
        const { opened, hitHazard } = dig(b, age.cols, age.rows, first);
        expect(hitHazard).toBe(false);
        expect(opened.length).toBeGreaterThan(1); // the first dig always opens ground
      }
    }
  });

  it('numbers match the hazards around them', () => {
    const b = layHazards(createBoard(9, 11), 9, 11, 15, 50, seededRandom(42));
    b.forEach((c, i) => expect(c.near).toBe(neighbours(i, 9, 11).filter((n) => b[n].hazard).length));
  });

  it('opening everything safe clears the board, and marks are not dug', () => {
    let b = layHazards(createBoard(8, 8), 8, 8, 10, 0, seededRandom(7));
    const safe = b.findIndex((c, i) => !c.hazard && i !== 0);
    b = toggleMark(b, safe);
    expect(dig(b, 8, 8, safe).opened).toHaveLength(0);
    b = toggleMark(b, safe);
    b.forEach((c, i) => { if (!c.hazard) b = dig(b, 8, 8, i).board; });
    expect(isCleared(b)).toBe(true);
  });

  it('digs around a number only when its eyes are all placed', () => {
    let b = layHazards(createBoard(8, 8), 8, 8, 10, 0, seededRandom(3));
    b = dig(b, 8, 8, 0).board;
    const n = b.findIndex((c) => c.open && c.near > 0);
    expect(digAround(b, 8, 8, n).opened).toHaveLength(0);
    for (const x of neighbours(n, 8, 8)) if (b[x].hazard) b = toggleMark(b, x);
    const result = digAround(b, 8, 8, n);
    expect(result.hitHazard).toBe(false);
  });

  it("Joel's fortune never lands on the tile that was asked about", () => {
    const b = layHazards(createBoard(10, 16), 10, 16, 32, 0, seededRandom(9));
    for (let i = 0; i < b.length; i++) {
      const t = joelsDrift(b, 10, 16, i, seededRandom(i + 1));
      expect(t).not.toBe(i);
      expect(b[t].open).toBe(false);
    }
  });
});
