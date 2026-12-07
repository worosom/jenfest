// The four Gatherings of the Chronicles, each a board. Every Age hides what that Age is
// remembered for, and lends one help drawn from its own chapter.

export const AGES = [
  {
    id: 'uncertain',
    numeral: 'I',
    name: 'The Uncertain Age',
    cols: 8,
    rows: 8,
    hazards: 10,
    hazard: { one: 'Quad', many: 'Quads', glyph: '🛞' },
    tagline: 'Fewer than fifteen came. No rules were spoken aloud, save two.',
    intro: 'No banners mark this place. Somewhere under the grass, quads are waiting. Dig anywhere to begin: the first dig is always safe, for no ill omen carries corn.',
    help: null,
    lost: ['A quad came roaring over the rise.', 'These words were not debated. They were accepted: No Quads.'],
    won: ['No blood was shed.', 'Seeing this, the Folk understood that such a ting must occur again.'],
  },
  {
    id: 'expansion',
    numeral: 'II',
    name: 'The Age of Expansion',
    cols: 9,
    rows: 11,
    hazards: 15,
    hazard: { one: 'jar of White Lightning', many: 'jars of White Lightning', short: 'Jars', glyph: '🫙' },
    tagline: "The land awakened, and Wally's still ran openly and without apology.",
    intro: "Wally's jars are buried all over the grounds, clear and dangerous in their generosity. Dig anywhere to begin: the first dig is always safe.",
    help: 'wally',
    lost: ['You drank from the jar.', 'The spirit was powerful, clear, and dangerous in its generosity.'],
    won: ['The world had grown too large to deny.', 'For the land had awakened, and it would not sleep again.'],
  },
  {
    id: 'excess',
    numeral: 'III',
    name: 'The Age of Excess',
    cols: 9,
    rows: 14,
    hazards: 22,
    hazard: { one: 'Deposit', many: 'Deposits', glyph: '💩' },
    tagline: 'Nearly sixty came, in the hottest heat yet. Someting was left behind.',
    intro: 'Within the Great Common House someting was deposited, and it was not alone. Dig anywhere to begin: the first dig is always safe.',
    help: 'glowstick',
    lost: ['You found it.', 'Whispers spread faster than the smell: "This is Orcish behavior."'],
    won: ['Too much was planned. Too little was accomplished.', 'And still: if you were nothing, you were something at RemFest.'],
  },
  {
    id: 'reflection',
    numeral: 'IV',
    name: 'The Age of Reflection',
    cols: 10,
    rows: 16,
    hazards: 32,
    hazard: { one: 'Narc', many: 'Narcs', glyph: '🕵️' },
    tagline: 'A hundred came. Word had spread too far, and Narcs heard the call.',
    intro: 'Narcs are among the Folk, and they look like everyone else. Dig anywhere to begin: the first dig is always safe.',
    help: 'joel',
    lost: ['A Narc.', 'There are no narcs here. There are no quads. Except, it turns out, this one.'],
    won: ['Attendance was earned, not granted.', 'Time will tell who you choose to be.'],
  },
];

export const HELPS = {
  wally: {
    label: "Wally's refill",
    note: 'The first jar you dig up does not end it. Wally appears again to refill the jar.',
    used: 'Wally appeared again to refill the jar, as though he had never left. That was the only refill.',
  },
  glowstick: {
    label: 'Throw the glowstick',
    aim: 'Tap where to throw it. Light will streak through the dark for a moment.',
    note: 'Once per Age: light up a tile and its neighbours for a moment. From the Glowstick Wars, fought in the barn without warning.',
  },
  joel: {
    label: 'Ask Joel',
    aim: 'Tap a tile to ask Joel about it. His answer will not be about that tile.',
    note: "Once per Age: ask Joel's fortune. It never answers the one who asked, but it attaches to the tile standing too close.",
  },
};

export const SURVIVED_KEY = 'remsweeper_survived';
