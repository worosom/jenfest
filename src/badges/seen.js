// Which badges this person has already been shown being earned, on this device:
// { [badgeId]: 'wax' | 'gold' }. A new device starts from what is already earned, silently,
// so people are never flooded with old badges.

const key = (uid) => `remquest_badges_seen_${uid}`;
const listeners = new Set();
const cache = new Map(); // uid -> [raw, parsed], so snapshots stay stable for React

export const RANK = { wax: 1, gold: 2 };

export const readSeen = (uid) => {
  if (!uid) return null;
  const raw = localStorage.getItem(key(uid));
  const hit = cache.get(uid);
  if (hit && hit[0] === raw) return hit[1];
  let parsed = null;
  try {
    parsed = raw ? JSON.parse(raw) : null;
  } catch {
    parsed = null;
  }
  cache.set(uid, [raw, parsed]);
  return parsed;
};

export const writeSeen = (uid, seen) => {
  if (!uid) return;
  localStorage.setItem(key(uid), JSON.stringify(seen));
  listeners.forEach((fn) => fn());
};

// Marks one badge as shown at a level (never lowers it)
export const markSeen = (uid, badgeId, level) => {
  const seen = { ...(readSeen(uid) || {}) };
  if ((RANK[seen[badgeId]] || 0) < RANK[level]) {
    seen[badgeId] = level;
    writeSeen(uid, seen);
  }
};

export const subscribeSeen = (fn) => {
  listeners.add(fn);
  const onStorage = (e) => e.key?.startsWith('remquest_badges_seen_') && fn();
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener('storage', onStorage);
  };
};
