// The Trading Cards, born in the Age of Excess: "small, printed likenesses of people, of moments,
// of jokes made permanent." Each deal draws ten from the vault, plus Joel and Darecy, who are
// always in it, because nobody can say who let them in.

export const CARDS = [
  { key: 'scott', name: 'Scott', title: 'the Loud', sigil: '📣', line: 'Scott was loud. Very loud.' },
  { key: 'hannah', name: 'Hannah', title: 'the Crab', sigil: '🦀', line: 'If you draw too near a Crab, you will be pinched.' },
  { key: 'rusty', name: 'Rusty', title: 'Pirate of Galveston', sigil: '🏴‍☠️', line: 'Fisherman by trade and seafarer by nature.' },
  { key: 'nunchucks', name: 'DJ Frozen Nunchucks', title: 'Hero of all RemFests past', sigil: '🎧', line: 'He arrived only carrying nunchucks, and thus earned a name that would follow him forever.', rare: true },
  { key: 'tyler', name: 'Tyler', title: 'the Synth Lord', sigil: '🎹', line: 'Some warriors choose swords. Tyler chose frequency.' },
  { key: 'gabriel', name: 'Brother Gabriel', title: 'the Staff Maker', sigil: '🎸', line: '“Sometimes all you need is some vodka and little common sense.”', rare: true },
  { key: 'mrremfest', name: 'Mr. RemFest', title: 'Eater of the fish', sigil: '🐟', line: '“I must eat fish.” No explanation followed, nor was one requested.', rare: true },
  { key: 'alexis', name: 'Alexis', title: 'Keeper of the Garden', sigil: '🌸', line: 'Flowers took root where none had before.' },
  { key: 'karl', name: 'King Karl', title: 'of the Rockies', sigil: '⚒️', line: 'A potter and a forger, a shaper of earth and fire alike.' },
  { key: 'miyagi', name: 'Mr. Miyagi', title: 'Sworn companion', sigil: '🥋', line: 'Some swore he could strike like a sudden storm when pressed.' },
  { key: 'roy', name: 'Lawyer Roy', title: 'the Bowler', sigil: '🎳', line: 'Entirely unannounced and wholly necessary.' },
  { key: 'uncle', name: 'Uncle Cousin', title: 'Kin, somehow', sigil: '🤝', line: 'He belonged, whether anyone could say why or not.' },
  { key: 'woods', name: 'Woods', title: 'Teller of stories', sigil: '📜', line: 'Truth and exaggeration sat comfortably side by side.', rare: true },
  { key: 'caleb', name: 'Caleb', title: 'the Wild Card Knight', sigil: '🃏', line: 'No one could say what he would do in any moment, only that it would matter.' },
  { key: 'chef', name: 'Chef', title: 'of staggering height', sigil: '🔪', line: 'The line between cook and combatant blurred.' },
  { key: 'hunter', name: 'Hunter', title: 'a true artist', sigil: '🎨', line: 'His way of seeing the world caused others to pause and look again.' },
  { key: 'wally', name: 'Wally', title: 'of the White Lightning', sigil: '🫙', line: 'It was not a metaphor. It was a still.' },
  { key: 'dillon', name: 'Dillon', title: 'King of the Lowlands', sigil: '🐞', line: 'By midnight, his Bugbucks held greater value than Jenbucks.' },
  { key: 'jordan', name: 'Jordan', title: 'Postmaster Jeneral', sigil: '📯', line: 'His efforts reshaped paths, spaces, and expectations.' },
  { key: 'alicia', name: 'Alicia the Green', title: 'of the Forest', sigil: '🌿', line: 'As though the woods themselves had decided to speak.' },
  { key: 'parsley', name: 'Parsley', title: 'the Piñata Summoner', sigil: '🪅', line: 'Whose acts rarely clarified anyting, and never by accident.' },
  { key: 'rabbit', name: 'Rabbit', title: 'of the Pirate Clan', sigil: '🎣', line: 'A Pirate’s job is to provide, not to interfere.' },
  { key: 'haggerty', name: 'Haggerty', title: 'of the Orc Clan', sigil: '🪨', line: 'Never before, or since, had an Orc been seen to smile so broadly.' },
  { key: 'jenny', name: 'Jenny', title: 'of the Thirtieth Year', sigil: '🎂', line: 'This RemFest was different. It was Jentrified.' },
];

// Always dealt. Joel's fortune lands on the card beside him; Darecy swaps two cards while you look.
export const JOEL = { key: 'joel', name: 'Joel', title: 'the Fortune-teller', sigil: '🔮', line: '“Who invites Joel?”', special: 'joel' };
export const DARECY = { key: 'darecy', name: 'Darecy', title: 'the corrupt goblin', sigil: '👺', line: 'Cursed not to destroy, but to confuse.', special: 'darecy' };

export const CARD_BY_KEY = Object.fromEntries([...CARDS, JOEL, DARECY].map((c) => [c.key, c]));

export const PAIRS = 12;
