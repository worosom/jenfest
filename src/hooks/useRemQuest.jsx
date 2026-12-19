import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { collection, collectionGroup, doc, onSnapshot } from 'firebase/firestore';
import { db } from '../config/firebase';
import { COMMON_FOLK_ID, MAIN_FACTIONS } from '../data/factions';

// Shared RemQuest state: the current user's role, the state of the world,
// every faction, and who has been excommunicated from / granted citizenship in which faction.

const RemQuestContext = createContext(null);

export const useRemQuest = () => {
  const context = useContext(RemQuestContext);
  if (!context) {
    throw new Error('useRemQuest must be used within RemQuestProvider');
  }
  return context;
};

export const RemQuestProvider = ({ user, children }) => {
  // Keyed by uid so a stale role never outlives a sign-out
  const [roleState, setRoleState] = useState({ uid: null, role: null });
  const role = user?.uid && roleState.uid === user.uid ? roleState.role : null;
  const [world, setWorld] = useState({});
  const [factions, setFactions] = useState({});
  const [factionsLoading, setFactionsLoading] = useState(true);
  const [banned, setBanned] = useState(new Set());
  const [citizens, setCitizens] = useState(new Set());

  useEffect(() => {
    if (!user?.uid) return;
    const uid = user.uid;
    return onSnapshot(
      doc(db, 'roles', uid),
      (snap) => setRoleState({ uid, role: snap.exists() ? snap.data() : null }),
      (error) => console.error('Error listening to role:', error),
    );
  }, [user?.uid]);

  useEffect(
    () =>
      onSnapshot(
        doc(db, 'world', 'state'),
        (snap) => setWorld(snap.exists() ? snap.data() : {}),
        (error) => console.error('Error listening to world state:', error),
      ),
    [],
  );

  useEffect(
    () =>
      onSnapshot(
        collection(db, 'factions'),
        (snapshot) => {
          const map = {};
          snapshot.docs.forEach((d) => {
            map[d.id] = { id: d.id, ...d.data() };
          });
          setFactions(map);
          setFactionsLoading(false);
        },
        (error) => {
          console.error('Error listening to factions:', error);
          setFactionsLoading(false);
        },
      ),
    [],
  );

  // Membership marks live in factions/{factionId}/banned/{uid} and .../citizens/{uid}
  useEffect(() => {
    const keyOf = (d) => `${d.ref.parent.parent.id}:${d.id}`;
    const unsubBanned = onSnapshot(
      collectionGroup(db, 'banned'),
      (snapshot) => setBanned(new Set(snapshot.docs.map(keyOf))),
      (error) => console.error('Error listening to excommunications:', error),
    );
    const unsubCitizens = onSnapshot(
      collectionGroup(db, 'citizens'),
      (snapshot) => setCitizens(new Set(snapshot.docs.map(keyOf))),
      (error) => console.error('Error listening to citizenships:', error),
    );
    return () => {
      unsubBanned();
      unsubCitizens();
    };
  }, []);

  const value = useMemo(() => {
    // A dissolved faction keeps its record (its name lives on in quests and the Chronicle, and its
    // id is never reused), but it leaves every list and its people return to the Common Folk.
    const byStanding = Object.values(factions).sort((a, b) => {
      // Main factions first, in the order the guide lists them; founded factions after, oldest first
      const ia = MAIN_FACTIONS.findIndex((m) => m.id === a.id);
      const ib = MAIN_FACTIONS.findIndex((m) => m.id === b.id);
      if (ia !== -1 || ib !== -1) return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
      return (a.createdAt?.toMillis?.() || 0) - (b.createdAt?.toMillis?.() || 0);
    });
    const factionList = byStanding.filter((f) => !f.dissolved);
    const dissolvedList = byStanding.filter((f) => f.dissolved);

    const isBanned = (factionId, uid) => banned.has(`${factionId}:${uid}`);
    const isCitizen = (factionId, uid) => citizens.has(`${factionId}:${uid}`);

    // A participant's faction as everyone else sees it: their pledge, unless they were
    // excommunicated or the faction no longer exists. Everyone else is Common Folk.
    const effectiveFactionId = (uid, pledgedFactionId) => {
      if (!pledgedFactionId || !factions[pledgedFactionId] || factions[pledgedFactionId].dissolved || isBanned(pledgedFactionId, uid)) {
        return COMMON_FOLK_ID;
      }
      return pledgedFactionId;
    };

    return {
      isQuestmaster: role?.questmaster === true,
      world,
      jenbucksBurned: world.jenbucksBurned === true,
      factions,
      factionList,
      dissolvedList,
      factionsLoading,
      getFaction: (id) => factions[id] || null,
      isBanned,
      isCitizen,
      effectiveFactionId,
      leaderOf: (uid) => factionList.filter((f) => f.leaderId && f.leaderId === uid),
    };
  }, [role, world, factions, factionsLoading, banned, citizens]);

  return <RemQuestContext.Provider value={value}>{children}</RemQuestContext.Provider>;
};
