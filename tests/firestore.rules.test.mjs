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
