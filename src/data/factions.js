// The main factions of RemQuest, as set down in the Faction Leader Guide.
// "Main Factions, though other might arise or be created."
// Seeded into Firestore by a Questmaster from the Questmaster Hall.

export const COMMON_FOLK_ID = 'common-folk';

export const MAIN_FACTIONS = [
  {
    id: 'noble-knights',
    name: 'Noble Knights of Friendswood',
    emoji: '🛡️',
    color: '#3d5c6e',
    description:
      'The old guard. Loyalty, honor, tradition, brotherhood, and protecting RemFest.',
  },
  {
    id: 'orcs',
    name: 'Orcs / Orc Clans',
    emoji: '🦷',
    color: '#4d5e3f',
    description:
      'Rowdy, competitive, territorial, proud, and chaotic. Their theme has been "Tin and Teeth."',
  },
  {
    id: 'garden',
    name: 'Fairies & Elves / The Garden',
    emoji: '🌿',
    color: '#6b7c5d',
    description:
      'Nature, preservation, subtlety, healing, plants, magic, and keeping the Garden protected.',
  },
  {
    id: 'highlands',
    name: 'Highland Aristocrats / Highlands',
    emoji: '🏰',
    color: '#b8860b',
    description:
      'The upper-class faction. Comfort, resources, status, wealth, and a little superiority over everyone below them.',
  },
  {
    id: COMMON_FOLK_ID,
    name: 'Common Folk',
    emoji: '🔨',
    color: '#6b5444',
    description:
      'Scrappy, resourceful, rebuilding, scavenging, making things work, and surviving whatever gets thrown at them. Usually newcomers, and anyone who is not part of a true Faction or Clan.',
  },
  {
    id: 'unstable',
    name: 'The Unstable',
    emoji: '🌀',
    color: '#6a4c7d',
    description:
      'Chaos, unpredictability, weirdness, disruption, and events that nobody remembers quite the same way. Hannah "The Crab" has been their leader.',
  },
  {
    id: 'pirates',
    name: 'Pirates of Galveston',
    emoji: '🏴‍☠️',
    color: '#2d4654',
    description:
      'Fishing, treasure, trading, stealing, smuggling, water, fire, booze, and general pirate behavior. Rusty is heavily associated with them.',
  },
  {
    id: 'red-coats',
    name: 'The Red Coats',
    emoji: '🎖️',
    color: '#c14a3a',
    description:
      'Order, organization, leadership, mediation, patrols, ceremony, and trying to keep everyone else under some semblance of control. Jenny has been their leader.',
  },
];
