// RemSweeper: the rules of the board, kept apart from the screen so they can be tested.
//
// A board is a flat array of cells, read left to right, top to bottom:
//   { hazard: bool, near: number, open: bool, marked: bool }
// Hazards are laid only after the first dig, around where it landed, so the first dig is
// always safe and always opens ground ("no ill omen carries corn").

export const createBoard = (cols, rows) =>
  Array.from({ length: cols * rows }, () => ({ hazard: false, near: 0, open: false, marked: false }));

export const neighbours = (index, cols, rows) => {
  const x = index % cols;
  const y = Math.floor(index / cols);
  const out = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && nx < cols && ny >= 0 && ny < rows) out.push(ny * cols + nx);
    }
  }
  return out;
};

// Small seeded generator, so a board can be replayed in tests
export const seededRandom = (seed) => {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
};

export const layHazards = (board, cols, rows, count, safeIndex, random = Math.random) => {
  const keepClear = new Set([safeIndex, ...neighbours(safeIndex, cols, rows)]);
  // On a crowded board, fall back to keeping only the first cell clear
  const pool = board.map((_, i) => i).filter((i) => (board.length - keepClear.size >= count ? !keepClear.has(i) : i !== safeIndex));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const hazards = new Set(pool.slice(0, count));
  return board.map((cell, i) => ({
    ...cell,
    hazard: hazards.has(i),
    near: neighbours(i, cols, rows).filter((n) => hazards.has(n)).length,
  }));
};

// Opens a cell; empty ground keeps opening outward. Returns the new board and the cells opened,
// in the order they opened, so the screen can animate them outward from where you dug.
export const dig = (board, cols, rows, index) => {
  const cell = board[index];
  if (!cell || cell.open || cell.marked) return { board, opened: [], hitHazard: false };
  const next = board.slice();
  if (cell.hazard) {
    next[index] = { ...cell, open: true };
    return { board: next, opened: [index], hitHazard: true };
  }
  const opened = [];
  const queue = [index];
  const seen = new Set(queue);
  while (queue.length) {
    const i = queue.shift();
    const c = next[i];
    if (c.open || c.marked || c.hazard) continue;
    next[i] = { ...c, open: true };
    opened.push(i);
    if (c.near === 0) {
      for (const n of neighbours(i, cols, rows)) {
        if (!seen.has(n)) {
          seen.add(n);
          queue.push(n);
        }
      }
    }
  }
  return { board: next, opened, hitHazard: false };
};

// Digging an opened number whose marks already match it digs every unmarked neighbour
export const digAround = (board, cols, rows, index) => {
  const cell = board[index];
  if (!cell?.open || cell.near === 0) return { board, opened: [], hitHazard: false, hazardIndex: -1 };
  const around = neighbours(index, cols, rows);
  const marks = around.filter((n) => board[n].marked).length;
  if (marks !== cell.near) return { board, opened: [], hitHazard: false, hazardIndex: -1 };
  let next = board;
  const opened = [];
  let hazardIndex = -1;
  for (const n of around) {
    const result = dig(next, cols, rows, n);
    next = result.board;
    opened.push(...result.opened);
    if (result.hitHazard && hazardIndex < 0) hazardIndex = n;
  }
  return { board: next, opened, hitHazard: hazardIndex >= 0, hazardIndex };
};

export const toggleMark = (board, index) => {
  const cell = board[index];
  if (!cell || cell.open) return board;
  const next = board.slice();
  next[index] = { ...cell, marked: !cell.marked };
  return next;
};

export const isCleared = (board) => board.every((c) => c.hazard || c.open);

export const marksPlaced = (board) => board.reduce((n, c) => n + (c.marked ? 1 : 0), 0);

// Joel's fortune never answers the cell you asked about. It drifts to a covered neighbour
// instead (or, failing that, to any covered cell) and tells the truth about that one.
export const joelsDrift = (board, cols, rows, askedIndex, random = Math.random) => {
  const covered = (i) => !board[i].open && !board[i].marked;
  let choices = neighbours(askedIndex, cols, rows).filter(covered);
  if (!choices.length) choices = board.map((_, i) => i).filter((i) => i !== askedIndex && covered(i));
  if (!choices.length) return -1;
  return choices[Math.floor(random() * choices.length)];
};

// The glowstick lights the cell and its neighbours for a moment
export const lightArea = (index, cols, rows) => [index, ...neighbours(index, cols, rows)];
