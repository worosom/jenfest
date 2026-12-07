import { useEffect, useState } from 'react';
import { collection, doc, getCountFromServer, getDoc, query, setDoc, where } from 'firebase/firestore';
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

// Everything a profile's badges are made from. Public things (posts, activities, replies, RSVPs)
// are counted from the data itself, so what people did before badges existed counts too.
// Direct messages are private, so only their sender can count them; when you open your own
// profile the count is saved to your user document, where everyone can see the badge.
export const useProfileBadges = (uid) => {
  const { user } = useAuth();
  const { users } = useUsers();
  const { getFaction, leaderOf } = useRemQuest();
  const [counts, setCounts] = useState({ uid: null });
  const profile = users?.[uid];
  const own = user?.uid === uid;

  useEffect(() => {
    if (!uid) return;
    let alive = true;
    const posts = collection(db, 'posts');
    Promise.all([
      count(query(posts, where('authorId', '==', uid))),
      count(query(posts, where('authorId', '==', uid), where('isActivity', '==', true))),
      count(query(posts, where('attendees', 'array-contains', uid))),
      count(query(collection(db, 'replies'), where('authorId', '==', uid))),
      getDoc(doc(db, 'roles', uid))
        .then((s) => (s.exists() && s.data().questmaster ? 1 : 0))
        .catch(() => 0),
      own ? count(query(collection(db, 'messages'), where('senderId', '==', uid))) : Promise.resolve(null),
    ]).then(([all, hosted, attended, replies, questmaster, sent]) => {
      if (!alive) return;
      setCounts({
        uid,
        posts: all === null ? null : Math.max(0, all - (hosted || 0)),
        hosted,
        attended,
        replies,
        questmaster,
        sent,
      });
    });
    return () => {
      alive = false;
    };
  }, [uid, own]);

  // Keep the public count of sent messages up to date (only ever raised)
  const storedSent = profile?.messagesSent || 0;
  const countedSent = counts.uid === uid ? counts.sent : null;
  useEffect(() => {
    if (!own || countedSent === null || countedSent <= storedSent) return;
    setDoc(doc(db, 'users', uid), { messagesSent: countedSent }, { merge: true }).catch(() => {});
  }, [own, uid, countedSent, storedSent]);

  const factionId = profile?.factionId;
  const pledged = factionId && factionId !== COMMON_FOLK_ID && getFaction?.(factionId);
  const stats = {
    ...(counts.uid === uid ? counts : {}),
    messagesSent: Math.max(storedSent, countedSent || 0),
    games: profile?.games,
    faction: leaderOf?.(uid)?.length ? 2 : pledged ? 1 : 0,
    // Accounts made since RemQuest carry `joinedIn`; older ones were made in the JENfest days
    jentrified: profile && !profile.joinedIn ? 1 : 0,
  };

  return { levels: levelsFor(stats), loading: counts.uid !== uid, own };
};
