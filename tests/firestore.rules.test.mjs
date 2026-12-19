import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, collectionGroup, getDocs, addDoc, writeBatch, serverTimestamp, query, where, or, and, getCountFromServer } from 'firebase/firestore';
import { beforeAll, beforeEach, afterAll, test } from 'vitest';

let env;
beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-remquest-rules',
    firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8080 },
  });
});
afterAll(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'roles/qm'), { questmaster: true });
    await setDoc(doc(db, 'factions/pirates'), { name: 'Pirates', isMain: true, leaderId: 'leader', createdBy: 'qm' });
    await setDoc(doc(db, 'factionSecrets/pirates'), { secrets: ['x'] });
    await setDoc(doc(db, 'users/alice'), { uid: 'alice', displayName: 'Alice' });
    await setDoc(doc(db, 'users/bob'), { uid: 'bob', factionId: 'pirates' });
    await setDoc(doc(db, 'factions/pirates/banned/bob'), { by: 'leader' });
    await setDoc(doc(db, 'elections/pirates'), { status: 'open' });
    await setDoc(doc(db, 'elections/pirates/candidates/leader'), { pitch: 'me' });
  });
});
const as = (uid) => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).firestore();

test('roles: only questmasters appoint', async () => {
  await assertFails(setDoc(doc(as('alice'), 'roles/alice'), { questmaster: true }));
  await assertSucceeds(setDoc(doc(as('qm'), 'roles/alice'), { questmaster: true }));
  await assertSucceeds(getDoc(doc(as(null), 'roles/qm')));
});

test('faction secrets are private', async () => {
  await assertFails(getDoc(doc(as(null), 'factionSecrets/pirates')));
  await assertFails(getDoc(doc(as('alice'), 'factionSecrets/pirates')));
  await assertSucceeds(getDoc(doc(as('leader'), 'factionSecrets/pirates')));
  await assertSucceeds(getDoc(doc(as('qm'), 'factionSecrets/pirates')));
  await assertSucceeds(setDoc(doc(as('leader'), 'factionSecrets/pirates'), { rumors: ['y'] }, { merge: true }));
  await assertFails(setDoc(doc(as('alice'), 'factionSecrets/pirates'), { rumors: ['y'] }));
  await assertSucceeds(getDoc(doc(as(null), 'factions/pirates')));
});

test('founding a faction', async () => {
  const db = as('alice');
  const b = writeBatch(db);
  b.set(doc(db, 'factions/frogs'), { name: 'Frogs', leaderId: 'alice', createdBy: 'alice', isMain: false, createdAt: serverTimestamp() });
  b.update(doc(db, 'users/alice'), { factionId: 'frogs' });
  await assertSucceeds(b.commit());
  await assertFails(setDoc(doc(db, 'factions/x'), { leaderId: 'bob', createdBy: 'alice', isMain: false }));
  await assertFails(setDoc(doc(db, 'factions/y'), { leaderId: 'alice', createdBy: 'alice', isMain: true }));
  await assertFails(setDoc(doc(db, 'factions/z'), { leaderId: 'alice', createdBy: 'alice', isMain: false, electionStatus: 'decided' }));
});

test('leaders edit but cannot change leadership', async () => {
  await assertSucceeds(updateDoc(doc(as('leader'), 'factions/pirates'), { motto: 'Yarr' }));
  await assertFails(updateDoc(doc(as('leader'), 'factions/pirates'), { leaderId: 'alice' }));
  await assertFails(updateDoc(doc(as('leader'), 'factions/pirates'), { electionStatus: 'decided' }));
  await assertFails(updateDoc(doc(as('alice'), 'factions/pirates'), { motto: 'mine' }));
  await assertSucceeds(updateDoc(doc(as('qm'), 'factions/pirates'), { leaderId: 'alice', electionStatus: 'decided' }));
  await assertFails(deleteDoc(doc(as('leader'), 'factions/pirates')));
});

test('excommunication and citizenship', async () => {
  await assertSucceeds(setDoc(doc(as('leader'), 'factions/pirates/citizens/alice'), { by: 'leader' }));
  await assertSucceeds(setDoc(doc(as('leader'), 'factions/pirates/banned/alice'), { by: 'leader' }));
  await assertFails(setDoc(doc(as('alice'), 'factions/pirates/banned/bob'), {}));
  await assertFails(deleteDoc(doc(as('bob'), 'factions/pirates/banned/bob')));
  await assertSucceeds(getDocs(collectionGroup(as(null), 'banned')));
  await assertSucceeds(getDocs(collectionGroup(as(null), 'citizens')));
});

test('pledging respects excommunication', async () => {
  await assertSucceeds(updateDoc(doc(as('alice'), 'users/alice'), { factionId: 'pirates' }));
  await assertSucceeds(updateDoc(doc(as('alice'), 'users/alice'), { factionId: null }));
  // bob is banned from pirates: can still edit his profile, can leave, cannot re-pledge
  await assertSucceeds(updateDoc(doc(as('bob'), 'users/bob'), { bio: 'hi' }));
  await assertSucceeds(updateDoc(doc(as('bob'), 'users/bob'), { factionId: 'garden' }));
  await assertFails(updateDoc(doc(as('bob'), 'users/bob'), { factionId: 'pirates' }));
  await assertFails(updateDoc(doc(as('alice'), 'users/bob'), { factionId: null }));
  // first login creates a profile
  await assertSucceeds(setDoc(doc(as('carol'), 'users/carol'), { uid: 'carol', campLocation: null }));
});

test('elections', async () => {
  await assertSucceeds(setDoc(doc(as('alice'), 'elections/pirates/candidates/alice'), { pitch: 'p' }));
  await assertFails(setDoc(doc(as('alice'), 'elections/pirates/candidates/bob'), { pitch: 'p' }));
  await assertSucceeds(setDoc(doc(as('alice'), 'elections/pirates/votes/alice'), { candidateId: 'leader' }));
  await assertFails(setDoc(doc(as('alice'), 'elections/pirates/votes/bob'), { candidateId: 'leader' }));
  await assertFails(setDoc(doc(as('carol'), 'elections/pirates/votes/carol'), { candidateId: 'nobody' }));
  await assertFails(setDoc(doc(as('alice'), 'elections/pirates'), { status: 'decided' }));
  await assertSucceeds(setDoc(doc(as('qm'), 'elections/pirates'), { status: 'closed' }, { merge: true }));
  await assertFails(setDoc(doc(as('carol'), 'elections/pirates/votes/carol'), { candidateId: 'leader' }));
  await assertFails(setDoc(doc(as('carol'), 'elections/pirates/candidates/carol'), { pitch: 'late' }));
  await assertSucceeds(deleteDoc(doc(as('qm'), 'elections/pirates/votes/alice')));
});

test('the burning', async () => {
  const react = (db) => addDoc(collection(db, 'jenbucksReactions'), { postId: 'p', userId: 'alice', authorId: 'bob', amount: 1 });
  await assertSucceeds(react(as('alice')));
  await assertFails(setDoc(doc(as('alice'), 'world/state'), { jenbucksBurned: true }));
  const qm = as('qm');
  const b = writeBatch(qm);
  b.set(doc(qm, 'world/state'), { jenbucksBurned: true, burnedAt: serverTimestamp() }, { merge: true });
  b.set(doc(collection(qm, 'posts')), { authorId: 'qm', postType: 'chronicle', content: 'burned' });
  await assertSucceeds(b.commit());
  await assertFails(react(as('alice')));
});

test('existing collections unchanged', async () => {
  await assertSucceeds(addDoc(collection(as('alice'), 'posts'), { authorId: 'alice', content: 'hi' }));
  await assertFails(addDoc(collection(as(null), 'posts'), { content: 'hi' }));
  await assertSucceeds(getDocs(collection(as(null), 'posts')));
  await assertSucceeds(getDocs(collection(as(null), 'users')));
  await assertSucceeds(addDoc(collection(as('alice'), 'messages'), { senderId: 'alice', recipientId: 'bob' }));
});

test('direct messages are readable only by their sender and recipient', async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'messages/m1'), { senderId: 'alice', recipientId: 'bob', content: 'hi', read: false });
  });
  await assertFails(getDoc(doc(as(null), 'messages/m1')));
  await assertFails(getDoc(doc(as('carol'), 'messages/m1')));
  await assertFails(getDocs(collection(as('carol'), 'messages')));
  await assertSucceeds(getDoc(doc(as('alice'), 'messages/m1')));
  await assertSucceeds(getDoc(doc(as('bob'), 'messages/m1')));
  // The app's own queries: the inbox, one conversation, unread count, and counting your own sent messages
  const bob = as('bob');
  await assertSucceeds(getDocs(query(collection(bob, 'messages'), or(where('senderId', '==', 'bob'), where('recipientId', '==', 'bob')))));
  await assertSucceeds(getDocs(query(collection(bob, 'messages'), or(
    and(where('senderId', '==', 'bob'), where('recipientId', '==', 'alice')),
    and(where('senderId', '==', 'alice'), where('recipientId', '==', 'bob')),
  ))));
  await assertSucceeds(getDocs(query(collection(bob, 'messages'), where('recipientId', '==', 'bob'), where('read', '==', false))));
  await assertSucceeds(getCountFromServer(query(collection(as('alice'), 'messages'), where('senderId', '==', 'alice'))));
  await assertFails(getCountFromServer(query(collection(as('carol'), 'messages'), where('senderId', '==', 'alice'))));
});

test('quests: submitting', async () => {
  const quest = (extra = {}) => ({ userId: 'alice', title: 'Bring us firewood', story: 'Two armfuls.', giverFactionId: 'pirates', status: 'pending', createdAt: serverTimestamp(), ...extra });
  await assertSucceeds(setDoc(doc(as('alice'), 'quests/q1'), quest()));
  await assertSucceeds(setDoc(doc(as('alice'), 'quests/q2'), quest({ giverFactionId: null, photoURL: 'https://x/y.jpg' })));
  await assertFails(setDoc(doc(as(null), 'quests/q3'), quest()));
  await assertFails(setDoc(doc(as('alice'), 'quests/q3'), quest({ userId: 'bob' })));
  await assertFails(setDoc(doc(as('alice'), 'quests/q3'), quest({ status: 'confirmed' })));
  await assertFails(setDoc(doc(as('alice'), 'quests/q3'), quest({ honour: 'Friend of the Pirates' })));
  await assertFails(setDoc(doc(as('alice'), 'quests/q3'), quest({ title: '' })));
  await assertFails(setDoc(doc(as('alice'), 'quests/q3'), quest({ giverFactionId: 'nobody' })));
  await assertSucceeds(getDocs(collection(as(null), 'quests')));
});

test('quests: the quest-giver confirms', async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'quests/p'), { userId: 'alice', title: 'Share a drink with a Pirate', giverFactionId: 'pirates', status: 'pending' });
    await setDoc(doc(db, 'quests/qm'), { userId: 'alice', title: 'Ask the Wizard why the pond is angry', giverFactionId: null, status: 'pending' });
    await setDoc(doc(db, 'quests/own'), { userId: 'leader', title: 'Mine', giverFactionId: 'pirates', status: 'pending' });
  });
  const decide = (uid, id, extra = {}) =>
    updateDoc(doc(as(uid), `quests/${id}`), { status: 'confirmed', decidedBy: uid, decidedAt: serverTimestamp(), ...extra });

  await assertFails(decide('alice', 'p'));            // not yourself
  await assertFails(decide('bob', 'p'));              // not a stranger
  await assertFails(decide('leader', 'qm'));          // a leader only confirms their faction's quests
  await assertFails(decide('leader', 'own'));         // nobody confirms their own
  await assertFails(decide('leader', 'p', { decidedBy: 'qm' }));
  await assertFails(decide('leader', 'p', { title: 'Something grander' }));
  await assertSucceeds(decide('leader', 'p', { honour: 'Friend of the Pirates' }));
  await assertFails(updateDoc(doc(as('leader'), 'quests/p'), { status: 'declined', decidedBy: 'leader' })); // decided once
  await assertSucceeds(updateDoc(doc(as('qm'), 'quests/p'), { status: 'declined', decidedBy: 'qm' }));      // Questmasters overturn
  await assertSucceeds(decide('qm', 'qm'));
  await assertSucceeds(decide('qm', 'own'));
});

test('quests: withdrawing and striking', async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'quests/pending'), { userId: 'alice', title: 'a', status: 'pending' });
    await setDoc(doc(db, 'quests/done'), { userId: 'alice', title: 'b', status: 'confirmed' });
    await setDoc(doc(db, 'quests/back'), { userId: 'alice', title: 'c', status: 'declined' });
  });
  await assertFails(deleteDoc(doc(as('bob'), 'quests/pending')));
  await assertSucceeds(deleteDoc(doc(as('alice'), 'quests/pending')));
  await assertSucceeds(deleteDoc(doc(as('alice'), 'quests/back')));
  await assertFails(deleteDoc(doc(as('alice'), 'quests/done')));
  await assertSucceeds(deleteDoc(doc(as('qm'), 'quests/done')));
});

test('dissolving a faction', async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'factions/frogs'), { name: 'Frogs', isMain: false, leaderId: 'alice', createdBy: 'alice' });
  });
  const dissolve = (uid, id, extra = {}) =>
    updateDoc(doc(as(uid), `factions/${id}`), { dissolved: true, dissolvedAt: serverTimestamp(), dissolvedBy: uid, ...extra });

  await assertFails(dissolve('bob', 'frogs'));                       // not a stranger
  await assertFails(dissolve('alice', 'frogs', { dissolvedBy: 'qm' }));
  await assertFails(dissolve('alice', 'frogs', { motto: 'Ribbit' })); // only the dissolving itself
  await assertFails(dissolve('leader', 'pirates'));                  // main factions: Questmasters only
  await assertFails(updateDoc(doc(as('leader'), 'factions/pirates'), { motto: 'Yarr', dissolved: false }));
  await assertSucceeds(dissolve('alice', 'frogs'));
  await assertFails(updateDoc(doc(as('alice'), 'factions/frogs'), { motto: 'Back again' })); // no more edits
  await assertFails(updateDoc(doc(as('alice'), 'factions/frogs'), { dissolved: false }));    // no restoring
  await assertSucceeds(updateDoc(doc(as('qm'), 'factions/frogs'), { dissolved: false }));
  await assertSucceeds(dissolve('qm', 'pirates'));
});
