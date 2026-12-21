import { useEffect, useRef, useState } from 'react';
import { arrayUnion, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from '../hooks/useAuth';
import { useUsers } from '../hooks/useUsers';
import { markSeen } from '../badges/seen';

// Badges for the games, kept on each participant's own user document:
//   users/{uid}.games.{gameId} = { triedAt, completedAt, ages? }
// Trying a game presses a wax seal (wax: a mark given to you); completing it earns gold leaf (honour).

export const GAME_BADGES = {
  remsweeper: {
    game: 'RemSweeper',
    sigil: '👁',
    tried: { name: 'Broke Ground', text: 'Dug at the Fair Grounds in RemSweeper.' },
    completed: { name: 'Survivor of the Ages', text: 'Survived an Age of the Chronicles in RemSweeper.' },
  },
  flappyrem: {
    game: 'FlappyRem',
    sigil: '🌽',
    tried: { name: 'Took Wing', text: 'Flew the Falcon in FlappyRem.' },
    completed: { name: 'Beyond the Fair Grounds', text: 'Carried the corn beyond the Fair Grounds.' },
  },
  robbedbank: {
    game: 'The Robbed Bank',
    sigil: '🃏',
    tried: { name: 'Entered the Bank', text: 'Turned a card in The Robbed Bank.' },
    completed: { name: 'Recovered the Cards', text: 'Recovered every card the robbers took.' },
  },
  hunterswallet: {
    game: "Where Is Hunter's Wallet?",
    sigil: '🦅',
    tried: { name: 'Kept an Eye Out', text: "Searched the tapestry for Hunter's Wallet." },
    completed: { name: 'Eagle Eyes', text: "Recovered Hunter's Wallet and all six relics, in Eagle Eye." },
  },
};

// Records progress in one game. Writes only what is new, and returns a toast to show
// when a badge is earned for the first time.
export const useGameRecord = (gameId) => {
  const { user } = useAuth();
  const { users } = useUsers();
  const saved = users?.[user?.uid]?.games?.[gameId] || {};
  const sent = useRef(new Set());
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const show = (kind) => {
    // Shown here, in the game, so the full ceremony does not repeat it afterwards
    markSeen(user.uid, `game-${gameId}`, kind === 'completed' ? 'gold' : 'wax');
    setToast({ key: Date.now(), kind, sigil: GAME_BADGES[gameId].sigil, ...GAME_BADGES[gameId][kind] });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3800);
  };

  const write = (fields) => {
    if (!user?.uid) return;
    setDoc(doc(db, 'users', user.uid), { games: { [gameId]: fields } }, { merge: true }).catch((error) =>
      console.error('Could not save the badge:', error),
    );
  };

  const tried = () => {
    if (!user?.uid || saved.triedAt || sent.current.has('tried')) return;
    sent.current.add('tried');
    write({ triedAt: serverTimestamp() });
    show('tried');
  };

  // `age` is for RemSweeper, which remembers which Ages were survived
  const completed = (age) => {
    if (!user?.uid) return;
    const fields = {};
    if (!saved.completedAt && !sent.current.has('completed')) {
      sent.current.add('completed');
      fields.completedAt = serverTimestamp();
      if (!saved.triedAt) fields.triedAt = serverTimestamp();
      show('completed');
    }
    if (age && !(saved.ages || []).includes(age) && !sent.current.has(`age:${age}`)) {
      sent.current.add(`age:${age}`);
      fields.ages = arrayUnion(age);
    }
    if (Object.keys(fields).length) write(fields);
  };

  return { tried, completed, toast };
};
