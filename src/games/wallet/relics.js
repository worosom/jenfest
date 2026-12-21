// Where Is Hunter's Wallet? — the tapestry, the relics, and where each can be hidden.
// Positions are percentages of the tapestry; sizes are in its design units (1664 wide).

const ROOT = '/games/wallet';

export const TAPESTRY = {
  version: 'regen-blur24-20261221042234',
  designWidth: 1664,
  base: { src: `${ROOT}/base.webp`, width: 1664, height: 2496 },
  // Sharper weaves, streamed in tiles only where you are looking, once zoomed past the base
  levels: [
    { width: 3328, height: 4992, tileSize: 1024, cols: 4, rows: 5, src: `${ROOT}/L0/{r}_{c}.webp` },
    { width: 6656, height: 9984, tileSize: 1024, cols: 7, rows: 10, src: `${ROOT}/L1/{r}_{c}.webp` },
  ],
};

// Every relic is woven in at 0.72 of its listed size, small enough to take a sharp eye
export const RELIC_SCALE = 0.72;

export const RELICS = [
  {
    id: 'wallet',
    name: "Hunter's Wallet",
    primary: true,
    lore: 'Lost somewhere between the easel and the Lowlands. Keep your eyes sharp.',
    baseSize: 56,
    spots: [
      { x: 22.5, y: 55.2, rot: -16, scale: 1.0, flipX: false, clue: 'Check near the wooden wagon wheel and the sack-laden handcart on the west edge of Downtown RemFest.' },
      { x: 35.0, y: 29.0, rot: 18, scale: 0.92, flipX: true, clue: 'Hunter was painting near the Highlands log cabin—check the ground below his easel.' },
      { x: 65.0, y: 52.8, rot: -8, scale: 0.95, flipX: false, clue: 'Someone dropped it crossing the wooden bridge toward the Lowlands.' },
      { x: 19.5, y: 79.8, rot: 24, scale: 0.95, flipX: false, clue: 'Search beside the canvas camp tent down near the lower-left riverbank.' },
    ],
  },
  {
    id: 'jug',
    name: "Wally's Moonshine Jug",
    lore: "From Wally's White Lightning Moonshine Factory. Drink the last drop and he returns.",
    baseSize: 66,
    spots: [
      { x: 85.5, y: 65.5, rot: -5, scale: 1.0, flipX: false, clue: 'Look among the barrels and merry drinkers on the east side of the Lowlands.' },
      { x: 21.5, y: 25.8, rot: 4, scale: 0.95, flipX: true, clue: 'Stashed right beside the rustic Highlands log cabin.' },
      { x: 67.91, y: 84.94, rot: -7, scale: 1.05, flipX: false, clue: 'Set down near the roaring midnight bonfire at the bottom right.' },
    ],
  },
  {
    id: 'fish',
    name: 'Raw River Fish',
    lore: '"I must eat fish." Pulled straight from the Domaschk waters without hesitation.',
    baseSize: 78,
    spots: [
      { x: 32.5, y: 86.0, rot: -14, scale: 1.0, flipX: false, clue: 'Swimming in the lower river between the rowboat and the splashing bathers.' },
      { x: 54.0, y: 56.5, rot: 12, scale: 0.92, flipX: true, clue: 'Washed onto the mossy bank of the upper stream near the Lowlands sign.' },
      { x: 27.79, y: 92.15, rot: -6, scale: 1.05, flipX: false, clue: 'Freshly landed near the wooden rowboat in the lower-left waters.' },
    ],
  },
  {
    id: 'card',
    name: 'Lost Trading Card',
    lore: 'Currency of memory itself—one of the 588 cards from the Jetral Bank.',
    baseSize: 52,
    spots: [
      { x: 82.8, y: 49.5, rot: 22, scale: 1.0, flipX: false, clue: 'Dropped on the woven carpet along the eastern tents of Downtown RemFest.' },
      { x: 73.5, y: 29.0, rot: -18, scale: 0.95, flipX: false, clue: "Left by the firewood beside the upper-right Highlands campfire, near the blacksmith's anvil." },
      { x: 34.5, y: 71.5, rot: 14, scale: 0.95, flipX: false, clue: 'Fluttered onto the grass near the great RemFest baseball diamond.' },
    ],
  },
  {
    id: 'nunchucks',
    name: 'Frozen Nunchucks',
    lore: 'Carried by DJ Frozen Nunchucks, hero of all RemFests past.',
    baseSize: 66,
    spots: [
      { x: 57.5, y: 66.2, rot: 15, scale: 1.0, flipX: false, clue: 'Resting near the smoky roasting spit in the middle of the Lowlands.' },
      { x: 47.93, y: 37.76, rot: -28, scale: 0.92, flipX: true, clue: 'Tucked beside the bustling market stalls in Downtown RemFest.' },
      { x: 82.18, y: 84.44, rot: 10, scale: 1.0, flipX: false, clue: 'Set down beside the bonfire and the Wheel of Chance in the lower right.' },
    ],
  },
  {
    id: 'crab',
    name: 'Hannah the Crab',
    lore: 'Unquestioned leader of the Unstable. Draw too near, and you will be pinched.',
    baseSize: 96,
    spots: [
      { x: 49.5, y: 88.5, rot: -4, scale: 1.05, flipX: false, clue: 'Lurking on the grassy southern riverbank, still clutching two gold coins.' },
      { x: 70.91, y: 55.09, rot: 8, scale: 0.92, flipX: true, clue: 'Scuttling out of the stream right beside the wooden bridge.' },
      { x: 76.0, y: 74.5, rot: -10, scale: 0.95, flipX: false, clue: 'Creeping through the reeds along the eastern bend of the lower river.' },
    ],
  },
  {
    id: 'dog',
    name: 'Good Dog',
    lore: 'A good dog will follow its people anywhere—and in the future, the only currency will be dogs.',
    baseSize: 88,
    spots: [
      { x: 24.0, y: 29.0, rot: 0, scale: 0.95, flipX: false, clue: 'Sniffing around the grassy yard below the Highlands log cabin.' },
      { x: 54.84, y: 55.09, rot: 0, scale: 0.95, flipX: true, clue: 'Trotting along the northern bank just west of the wooden bridge.' },
      { x: 32.15, y: 79.03, rot: 0, scale: 1.0, flipX: false, clue: 'Watching the crowd near the lower baseball diamond and horse riders.' },
    ],
  },
].map((r) => ({ primary: false, ...r, src: `${ROOT}/${r.id}.webp?v=1` }));

// One hiding spot per relic. Shuffled spots keep two relics off the same patch of tapestry
// (several share an area, such as the cabin yard and the bridge).
export const pickSpots = (shuffle, random = Math.random) => {
  if (!shuffle) return RELICS.map(() => 0);
  const MIN_DIST = 6; // percent of width/height
  let picks;
  for (let attempt = 0; attempt < 200; attempt++) {
    picks = RELICS.map((r) => Math.floor(random() * r.spots.length));
    const pts = picks.map((p, i) => RELICS[i].spots[p]);
    if (pts.every((a, i) => pts.every((b, j) => j <= i || Math.hypot(a.x - b.x, a.y - b.y) >= MIN_DIST))) return picks;
  }
  return picks;
};

export const hide = (shuffle, random) => {
  const picks = pickSpots(shuffle, random);
  return RELICS.map((r, i) => {
    const { spots, ...relic } = r;
    return { ...relic, ...spots[picks[i]] };
  });
};
