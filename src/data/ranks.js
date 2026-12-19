// A character's standing in RemQuest, earned one confirmed quest at a time.
// No points, no leaderboard: only how many quests a faction leader or a Questmaster has
// confirmed you saw through. `need` is that number.

export const RANKS = [
  { need: 0, sigil: '🥾', name: 'Wanderer', text: 'Arrived at RemFest with no quests to their name. Yet.' },
  { need: 1, sigil: '🪵', name: 'Errand-Runner', text: 'Saw a quest through. Someone, somewhere, got their firewood.' },
  { need: 3, sigil: '🗡️', name: 'Questling', text: 'Three quests done, and asking for more.' },
  { need: 6, sigil: '⚔️', name: 'Sworn Adventurer', text: 'Six quests done. The factions have started to know the name.' },
  { need: 10, sigil: '🏹', name: 'Champion of the Fair', text: 'Ten quests done. Leaders save the strange ones for them.' },
  { need: 15, sigil: '🐉', name: 'Hero of RemFest', text: 'Fifteen quests done. The kind of person the stories get told about.' },
  { need: 25, sigil: '🌟', name: 'Legend of the Gatherings', text: 'Twenty-five quests done. Started something much bigger than themselves.' },
];

// Where a number of confirmed quests puts someone: their rank, its level (counted from 1),
// the next rank, and how far along the way to it they are (0–1).
export const rankFor = (confirmed = 0) => {
  let index = 0;
  RANKS.forEach((r, i) => {
    if (confirmed >= r.need) index = i;
  });
  const rank = RANKS[index];
  const next = RANKS[index + 1] || null;
  const progress = next ? (confirmed - rank.need) / (next.need - rank.need) : 1;
  return { rank, level: index + 1, next, toNext: next ? next.need - confirmed : 0, progress };
};
