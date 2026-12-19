import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useRemQuest } from './useRemQuest';
import { rankFor } from '../data/ranks';

// Every submitted quest, shared by the Quests tab, profiles and the rank-up ceremony.
// quests/{id}: { userId, title, story, giverFactionId (null: the Questmasters), photoURL,
//               status: 'pending' | 'confirmed' | 'declined', decidedBy, decidedAt, honour, createdAt }
// One listener on the whole collection: a festival's worth of quests is small, and the
// offline cache means only changes are fetched after the first load.

const QuestsContext = createContext(null);

export const useQuests = () => {
  const context = useContext(QuestsContext);
  if (!context) throw new Error('useQuests must be used within QuestsProvider');
  return context;
};

const millis = (t) => t?.toMillis?.() ?? Date.now(); // a quest just sent has no server time yet

export const QuestsProvider = ({ user, children }) => {
  const { isQuestmaster, leaderOf } = useRemQuest();
  const [quests, setQuests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(
    () =>
      onSnapshot(
        collection(db, 'quests'),
        (snapshot) => {
          setQuests(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
          setLoading(false);
        },
        (error) => {
          console.error('Error listening to quests:', error);
          setLoading(false);
        },
      ),
    [],
  );

  const uid = user?.uid;
  const value = useMemo(() => {
    const newestFirst = [...quests].sort((a, b) => millis(b.createdAt) - millis(a.createdAt));
    const confirmed = newestFirst.filter((q) => q.status === 'confirmed');

    const confirmedCount = {};
    const honours = {};
    confirmed.forEach((q) => {
      confirmedCount[q.userId] = (confirmedCount[q.userId] || 0) + 1;
      if (q.honour) (honours[q.userId] ||= []).push(q.honour);
    });

    // Quests waiting on the signed-in person: sent to a faction they lead, or, for Questmasters,
    // any quest at all. Nobody confirms their own.
    const led = new Set(uid ? leaderOf(uid).map((f) => f.id) : []);
    const toConfirm = uid
      ? newestFirst
          .filter((q) => q.status === 'pending' && q.userId !== uid)
          .filter((q) => isQuestmaster || (q.giverFactionId && led.has(q.giverFactionId)))
          .reverse() // oldest waiting first
      : [];

    return {
      loading,
      mine: uid ? newestFirst.filter((q) => q.userId === uid) : [],
      toConfirm,
      recent: [...confirmed].sort((a, b) => millis(b.decidedAt) - millis(a.decidedAt)),
      confirmedCountOf: (id) => confirmedCount[id] || 0,
      honoursOf: (id) => honours[id] || [],
      rankOf: (id) => rankFor(confirmedCount[id] || 0),
      canConfirm: (q) =>
        !!uid && q.userId !== uid && (isQuestmaster || (!!q.giverFactionId && led.has(q.giverFactionId))),
    };
  }, [quests, loading, uid, isQuestmaster, leaderOf]);

  return <QuestsContext.Provider value={value}>{children}</QuestsContext.Provider>;
};
