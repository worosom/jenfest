// The Robbed Bank: the rules of the table, kept apart from the screen so they can be tested.
// A table is { cols, cards: [{ uid, key, up, matched }] } in reading order.

import { CARDS, DARECY, JOEL, PAIRS } from './cards';

const shuffle = (list, random) => {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export const deal = (cols, random = Math.random) => {
  const drawn = shuffle(CARDS, random).slice(0, PAIRS - 2).map((c) => c.key);
  const keys = [...drawn, JOEL.key, DARECY.key];
  const cards = shuffle([...keys, ...keys], random).map((key, uid) => ({ uid, key, up: false, matched: false }));
  return { cols, cards };
};

const faceDown = (cards, except = []) =>
  cards.map((c, i) => i).filter((i) => !cards[i].up && !cards[i].matched && !except.includes(i));

export const upUnmatched = (table) => table.cards.map((c, i) => i).filter((i) => table.cards[i].up && !table.cards[i].matched);

export const hideUnmatched = (table) => ({
  ...table,
  cards: table.cards.map((c) => (c.up && !c.matched ? { ...c, up: false } : c)),
});

// Neighbours along sides and corners, for Joel's sideways fortune
const around = (i, cols, count) => {
  const rows = Math.ceil(count / cols);
  const x = i % cols;
  const y = Math.floor(i / cols);
  const out = [];
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && nx < cols && ny >= 0 && ny < rows && ny * cols + nx < count) out.push(ny * cols + nx);
    }
  return out;
};

// Turns a card face up. Returns the new table and what happened:
//   match: the key matched this turn, or null
//   miss: two cards up that do not match (the screen turns them back after a moment)
//   peek: a card Joel's fortune landed on, shown briefly
//   swapped: two face-down positions Darecy exchanged
export const flip = (table, i, random = Math.random) => {
  const none = { table, match: null, miss: false, peek: -1, swapped: null, done: false };
  const card = table.cards[i];
  if (!card || card.up || card.matched) return none;
  let cards = table.cards.slice();
  // A third card turns the two misses back first
  if (upUnmatched(table).length >= 2) cards = hideUnmatched(table).cards.slice();
  cards[i] = { ...card, up: true };

  const result = { match: null, miss: false, peek: -1, swapped: null, done: false };
  const up = cards.map((c, n) => n).filter((n) => cards[n].up && !cards[n].matched);

  if (up.length === 2) {
    const [a, b] = up;
    if (cards[a].key === cards[b].key) {
      cards[a] = { ...cards[a], matched: true };
      cards[b] = { ...cards[b], matched: true };
      result.match = cards[a].key;
    } else {
      result.miss = true;
    }
  }

  // Specials act when turned up and are not yet matched
  if (!cards[i].matched && card.key === JOEL.key) {
    let choices = around(i, table.cols, cards.length).filter((n) => !cards[n].up && !cards[n].matched);
    if (!choices.length) choices = faceDown(cards, [i]);
    if (choices.length) result.peek = choices[Math.floor(random() * choices.length)];
  }
  if (!cards[i].matched && card.key === DARECY.key) {
    const pool = faceDown(cards);
    if (pool.length >= 2) {
      const a = pool[Math.floor(random() * pool.length)];
      const rest = pool.filter((n) => n !== a);
      const b = rest[Math.floor(random() * rest.length)];
      [cards[a], cards[b]] = [cards[b], cards[a]];
      result.swapped = [a, b];
    }
  }

  result.done = cards.every((c) => c.matched);
  return { ...result, table: { ...table, cards } };
};
