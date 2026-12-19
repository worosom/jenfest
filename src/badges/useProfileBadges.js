import { useEffect, useState } from 'react';
import { collection, doc, getCountFromServer, getDoc, onSnapshot, query, setDoc, where } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from '../hooks/useAuth';
import { useUsers } from '../hooks/useUsers';
import { useRemQuest } from '../hooks/useRemQuest';
import { COMMON_FOLK_ID } from '../data/factions';
import { levelsFor } from './catalog';

const count = (q) =>
  getCountFromServer(q)
    .then((s) => s.data().count)
    .catch(() => null); // offline, or not allowed: the badge simply waits

const queriesFor = (uid) => ({
  posts: query(collection(db, 'posts'), where('authorId', '==', uid)),
  hosted: query(collection(db, 'posts'), where('authorId', '==', uid), where('isActivity', '==', true)),
  attended: query(collection(db, 'posts'), where('attendees', 'array-contains', uid)),
  replies: query(collection(db, 'replies'), where('authorId', '==', uid)),
});

// Everything a profile's badges are made from. Public things (posts, activities, replies, RSVPs)
// are counted from the data itself, so what people did before badges existed counts too.
// For your own badges these are live, so an unlock is noticed the moment it happens.
// Direct messages are private, so only their sender can count them; the count is saved to the
// sender's user document, where everyone can see the badge.
export const useProfileBadges = (uid) => {
  const { user, firebaseReady } = useAuth();
  const { users, loading: usersLoading } = useUsers();
  const { getFaction, leaderOf, factionsLoading } = useRemQuest();
  const [counts, setCounts] = useState({ uid: null });
  const profile = users?.[uid];
  const own = !!uid && user?.uid === uid;

  // Someone else's profile: count once
  useEffect(() => {
    if (!uid || own) return;
    let alive = true;
    const q = queriesFor(uid);
    Promise.all([
      count(q.posts),
      count(q.hosted),
      count(q.attended),
      count(q.replies),
      getDoc(doc(db, 'roles', uid))
        .then((s) => (s.exists() && s.data().questmaster ? 1 : 0))
        .catch(() => 0),
    ]).then(([all, hosted, attended, replies, questmaster]) => {
      if (!alive) return;
      setCounts({ uid, posts: all === null ? null : Math.max(0, all - (hosted || 0)), hosted, attended, replies, questmaster });
    });
    return () => {
      alive = false;
    };
  }, [uid, own]);

  // Your own profile: listen, so the numbers move as you post, reply and RSVP
  useEffect(() => {
    if (!uid || !own) return;
    const q = queriesFor(uid);
    const live = {};
    const publish = () => {
      if (!['posts', 'attended', 'replies', 'questmaster'].every((k) => k in live)) return;
      setCounts((c) => ({ ...c, ...live, uid, ready: true }));
    };
    const unsubs = [
      onSnapshot(
        q.posts,
        (s) => {
          const hosted = s.docs.filter((d) => d.data().isActivity).length;
          live.posts = s.size - hosted;
          live.hosted = hosted;
          publish();
        },
        () => {},
      ),
      onSnapshot(q.attended, (s) => ((live.attended = s.size), publish()), () => {}),
      onSnapshot(q.replies, (s) => ((live.replies = s.size), publish()), () => {}),
      onSnapshot(
        doc(db, 'roles', uid),
        (s) => ((live.questmaster = s.exists() && s.data().questmaster ? 1 : 0), publish()),
        () => {},
      ),
    ];
    return () => unsubs.forEach((u) => u());
  }, [uid, own]);

  // Your own sent messages: private, so counted only once Firebase knows who you are
  useEffect(() => {
    if (!uid || !own || !firebaseReady) return;
    let alive = true;
    count(query(collection(db, 'messages'), where('senderId', '==', uid))).then((sent) => {
      if (alive) setCounts((c) => ({ ...c, uid, sent }));
    });
    return () => {
      alive = false;
    };
  }, [uid, own, firebaseReady]);

  // Keep the public count of sent messages up to date (only ever raised)
  const storedSent = profile?.messagesSent || 0;
  const countedSent = counts.uid === uid ? (counts.sent ?? null) : null;
  useEffect(() => {
    if (!own || countedSent === null || countedSent <= storedSent) return;
    setDoc(doc(db, 'users', uid), { messagesSent: countedSent }, { merge: true }).catch(() => {});
  }, [own, uid, countedSent, storedSent]);

  const factionId = profile?.factionId;
  const pledged = factionId && factionId !== COMMON_FOLK_ID && getFaction?.(factionId) && !getFaction(factionId).dissolved;
  const mine = counts.uid === uid ? counts : {};
  const stats = {
    ...mine,
    messagesSent: Math.max(storedSent, countedSent || 0),
    games: profile?.games,
    faction: leaderOf?.(uid)?.length ? 2 : pledged ? 1 : 0,
    // Accounts made since RemQuest carry `joinedIn`; older ones were made in the JENfest days
    jentrified: profile && !profile.joinedIn ? 1 : 0,
  };

  const countsLoaded = counts.uid === uid && (own ? !!counts.ready : true);
  // Ready means every source has answered, so nothing will appear "new" just by loading late
  const ready = countsLoaded && !usersLoading && !!profile && !factionsLoading;

  return { levels: levelsFor(stats), loading: !countsLoaded, ready, own };
};
