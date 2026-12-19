// Seeds the local Firebase emulators with test data. Never touches production:
// it only runs against the emulator and refuses otherwise.
//
//   npm run seed              # wipe, then: test participants, Alex as Questmaster, a few posts with JENbucks
//   npm run seed -- gathered  # same, plus the 8 main factions, pledges, a leader, and an open election
//
// Requires the emulators to be running (npm run emulators).

import admin from 'firebase-admin';
import { PERSONAS } from '../src/dev/personas.js';
import { MAIN_FACTIONS } from '../src/data/factions.js';

const PROJECT_ID = 'demo-remquest';
const FIRESTORE = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
process.env.FIRESTORE_EMULATOR_HOST = FIRESTORE;
process.env.FIREBASE_AUTH_EMULATOR_HOST ||= '127.0.0.1:9099';

const scenario = process.argv[2] || 'fresh';
if (!['fresh', 'gathered'].includes(scenario)) {
  console.error(`Unknown scenario "${scenario}". Use "fresh" or "gathered".`);
  process.exit(1);
}

try {
  await fetch(`http://${FIRESTORE}/`);
} catch {
  console.error(`No Firestore emulator at ${FIRESTORE}. Start it first: npm run emulators`);
  process.exit(1);
}

admin.initializeApp({ projectId: PROJECT_ID });
const db = admin.firestore();
const now = admin.firestore.FieldValue.serverTimestamp();

// Wipe everything so each seed starts from a known state
await fetch(`http://${FIRESTORE}/emulator/v1/projects/${PROJECT_ID}/databases/(default)/documents`, { method: 'DELETE' });
console.log('🧹 Cleared the Firestore emulator');

const batch = db.batch();

for (const p of PERSONAS) {
  batch.set(db.doc(`users/${p.uid}`), {
    uid: p.uid,
    displayName: p.displayName,
    email: p.email,
    photoURL: '',
    bio: p.bio,
    campLocation: null,
    factionId: null,
    // The newcomer joined in the RemQuest era; everyone else was here in the JENfest days
    ...(p.uid === 'dev-newcomer' ? { joinedIn: 'remquest' } : {}),
  });
  if (p.questmaster) {
    batch.set(db.doc(`roles/${p.uid}`), { questmaster: true, appointedBy: 'seed', appointedAt: now });
  }
}

const posts = [
  { id: 'seed-welcome', authorId: 'dev-jenny', title: 'Welcome to RemQuest', content: 'You do not decide to attend RemFest. At some point, you realize you already are.' },
  { id: 'seed-fish', authorId: 'dev-rusty', title: 'Fishing at dawn', content: 'Domaschk seas. Bring a line. Do not bring Mr. RemFest.' },
  { id: 'seed-nunchucks', authorId: 'dev-scott', title: 'Secret set tonight?', content: 'Rumor says DJ Frozen Nunchucks is in the barn. Unconfirmed. Loudly unconfirmed.' },
];
posts.forEach((post, i) => {
  batch.set(db.doc(`posts/${post.id}`), {
    authorId: post.authorId,
    title: post.title,
    content: post.content,
    media: [],
    mapLocation: null,
    isActivity: false,
    scheduledAt: null,
    attendees: [],
    published: true,
    createdAt: admin.firestore.Timestamp.fromMillis(Date.now() - (i + 1) * 3600_000),
  });
});

// An activity on the schedule, a reply, and a direct message, so every screen has something in it
const tomorrowEvening = new Date();
tomorrowEvening.setDate(tomorrowEvening.getDate() + 1);
tomorrowEvening.setHours(20, 0, 0, 0);
batch.set(db.doc('posts/seed-gospel-brunch'), {
  authorId: 'dev-alexis',
  title: "Brother Gabriel's Gospel Brunch",
  content: 'Forgiveness pairs well with food. Bring a cup.',
  media: [],
  mapLocation: null,
  isActivity: true,
  scheduledAt: admin.firestore.Timestamp.fromDate(tomorrowEvening),
  attendees: ['dev-alexis', 'dev-scott'],
  published: true,
  createdAt: admin.firestore.Timestamp.fromMillis(Date.now() - 30 * 60_000),
});
batch.set(db.doc('replies/seed-reply-1'), {
  postId: 'seed-fish',
  authorId: 'dev-hannah',
  content: 'I will be there. Do not draw too near.',
  createdAt: admin.firestore.Timestamp.fromMillis(Date.now() - 20 * 60_000),
});
batch.set(db.doc('messages/seed-dm-1'), {
  senderId: 'dev-hannah',
  recipientId: 'dev-alex',
  content: 'Who invites Joel?',
  read: false,
  createdAt: admin.firestore.Timestamp.fromMillis(Date.now() - 10 * 60_000),
});

// A few JENbucks reactions, so there is something to burn
[['dev-hannah', 'seed-welcome', 'dev-jenny'], ['dev-scott', 'seed-welcome', 'dev-jenny'], ['dev-alexis', 'seed-fish', 'dev-rusty']].forEach(
  ([userId, postId, authorId], i) => {
    batch.set(db.doc(`jenbucksReactions/seed-${i}`), { userId, postId, authorId, amount: 1, createdAt: now });
  },
);

if (scenario === 'gathered') {
  for (const { id, ...data } of MAIN_FACTIONS) {
    batch.set(db.doc(`factions/${id}`), { ...data, isMain: true, leaderId: null, createdBy: 'dev-alex', createdAt: now });
  }
  // Hannah leads the Unstable; Rusty and Scott walk with the Pirates and Knights
  batch.update(db.doc('factions/unstable'), { leaderId: 'dev-hannah', leaderTitle: 'The Crab', motto: 'Paths bend. Plans unravel.' });
  const pledges = { 'dev-hannah': 'unstable', 'dev-rusty': 'pirates', 'dev-scott': 'noble-knights', 'dev-jenny': 'red-coats', 'dev-alexis': 'garden', 'dev-dillon': 'orcs' };
  Object.entries(pledges).forEach(([uid, factionId]) => batch.update(db.doc(`users/${uid}`), { factionId }));
  batch.set(db.doc('factionSecrets/unstable'), { secrets: ['The Crab was seen behind the Bank.'], rumors: ['In the future, the only currency will be dogs.'] });

  // An open election for the Pirates, with Rusty standing and one vote cast
  batch.set(db.doc('elections/pirates'), { status: 'open', openedAt: now, confirmedLeaderId: null });
  batch.update(db.doc('factions/pirates'), { electionStatus: 'open' });
  batch.set(db.doc('elections/pirates/candidates/dev-rusty'), { pitch: 'Catching fish is what I do.', createdAt: now });
  batch.set(db.doc('elections/pirates/votes/dev-scott'), { candidateId: 'dev-rusty', createdAt: now });

  // Quests: Scott has three confirmed (a Questling), one waits on Hannah, one on the Questmasters
  const ago = (minutes) => admin.firestore.Timestamp.fromMillis(Date.now() - minutes * 60_000);
  const quests = [
    { id: 'firewood', userId: 'dev-scott', title: 'Bring us firewood', giverFactionId: 'unstable', status: 'confirmed', decidedBy: 'dev-hannah', at: 300 },
    { id: 'drink', userId: 'dev-scott', title: 'Share a drink with a Pirate', giverFactionId: 'unstable', status: 'confirmed', decidedBy: 'dev-hannah', at: 200, honour: 'Friend of the Unstable' },
    { id: 'signatures', userId: 'dev-scott', title: 'Obtain the signatures of three faction leaders', giverFactionId: null, status: 'confirmed', decidedBy: 'dev-alex', at: 100, story: 'Hannah signed in crab.' },
    { id: 'pond', userId: 'dev-rusty', title: 'Ask the Wizard why the pond is angry', giverFactionId: 'unstable', status: 'pending', at: 40, story: 'He said it remembers.' },
    { id: 'flower', userId: 'dev-alexis', title: 'Retrieve a Garden Flower', giverFactionId: null, status: 'pending', at: 15 },
  ];
  quests.forEach(({ id, at, ...q }) =>
    batch.set(db.doc(`quests/seed-${id}`), {
      story: '',
      photoURL: null,
      honour: null,
      decidedBy: null,
      ...q,
      createdAt: ago(at + 30),
      decidedAt: q.status === 'pending' ? null : ago(at),
    }),
  );
}

await batch.commit();

console.log(`🌱 Seeded "${scenario}": ${PERSONAS.length} participants, Alex is Questmaster, ${posts.length} posts`);
if (scenario === 'gathered') console.log('   + 8 factions, pledges, Hannah leads the Unstable, Pirates election open, quests');
console.log('   Open http://localhost:5173 and use the 🧪 button to switch participants.');
process.exit(0);
