import { GAME_BADGES } from '../games/badges';

// Every badge a participant can earn. Most have two marks: a wax seal for the first time
// (wax: a mark given to you) and gold leaf for doing it often or finishing it (gold: honour).
// A badge with only `gold` is a single honour.
//
// `need` is how many of `stat` it takes; game badges use the game's own tried/completed record.

export const BADGES = [
  {
    id: 'jentrified',
    sigil: '🔥',
    stat: 'jentrified',
    gold: { need: 1, name: 'Jentrified', text: 'Was here in the JENfest days, before the Burning.' },
  },
  {
    id: 'questmaster',
    sigil: '👑',
    stat: 'questmaster',
    gold: { need: 1, name: 'Questmaster', text: 'Holds a seat in the Questmaster Hall.' },
  },
  {
    id: 'faction',
    sigil: '🛡️',
    stat: 'faction',
    wax: { need: 1, name: 'Pledged', text: 'Pledged to a faction.' },
    gold: { need: 2, name: 'Faction Leader', text: 'Leads a faction.' },
  },
  {
    id: 'posting',
    sigil: '📜',
    stat: 'posts',
    wax: { need: 1, name: 'Nailed a Note', text: 'Posted a note to the Feed.' },
    gold: { need: 10, name: 'Town Crier', text: 'Posted ten notes to the Feed.' },
  },
  {
    id: 'hosting',
    sigil: '🍳',
    stat: 'hosted',
    wax: { need: 1, name: 'Called a Gathering', text: 'Hosted an activity.' },
    gold: { need: 5, name: 'Keeper of the Hearth', text: 'Hosted five activities.' },
  },
  {
    id: 'attending',
    sigil: '🔔',
    stat: 'attended',
    wax: { need: 1, name: 'Showed Up', text: 'Said they would attend an activity.' },
    gold: { need: 5, name: 'Stayed Present', text: 'Said they would attend five activities. Show up. Stay present.' },
  },
  {
    id: 'commenting',
    sigil: '💬',
    stat: 'replies',
    wax: { need: 1, name: 'Spoke Up', text: 'Replied to a note.' },
    gold: { need: 25, name: 'Loud. Very Loud.', text: 'Replied twenty-five times.' },
  },
  {
    id: 'texting',
    sigil: '✉️',
    stat: 'messagesSent',
    wax: { need: 1, name: 'Sent Word', text: 'Sent a direct message.' },
    gold: { need: 25, name: 'Keeper of the Post', text: 'Sent twenty-five direct messages.' },
  },
  ...Object.entries(GAME_BADGES).map(([gameId, g]) => ({
    id: `game-${gameId}`,
    sigil: g.sigil,
    game: gameId,
    wax: { need: 1, name: g.tried.name, text: g.tried.text },
    gold: { need: 2, name: g.completed.name, text: g.completed.text },
  })),
];

// How far along a badge someone is: 0 nothing, 1 a wax seal, 2 a game's completion
const gameStat = (games, gameId) => {
  const record = games?.[gameId];
  if (record?.completedAt) return 2;
  if (record?.triedAt) return 1;
  return 0;
};

// Works out each badge's level from the stats. Unknown stats (still loading) count as 0.
export const levelsFor = (stats) =>
  BADGES.map((badge) => {
    const value = badge.game ? gameStat(stats.games, badge.game) : Number(stats[badge.stat] || 0);
    const level = badge.gold && value >= badge.gold.need ? 'gold' : badge.wax && value >= badge.wax.need ? 'wax' : null;
    const next = level === 'gold' ? null : level === 'wax' ? badge.gold : badge.wax || badge.gold;
    return { badge, value, level, current: level ? badge[level] : null, next };
  });
