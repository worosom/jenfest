import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { ArrowLeft } from 'lucide-react';
import { db } from '../config/firebase';
import { useAuth } from '../hooks/useAuth';
import { useRemQuest } from '../hooks/useRemQuest';

const inputClass = 'w-full p-2 rounded-lg border border-[var(--color-warm-gray-300)] bg-white';

const slugify = (name) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40) || 'faction';

// "Expect new Factions/Clans/Religions/Roles/Characters to be formed."
// Whoever founds a faction is its leader by default.
const FoundFaction = () => {
  const { user } = useAuth();
  const { factions } = useRemQuest();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('🏳️');
  const [color, setColor] = useState('#7d5a46');
  const [description, setDescription] = useState('');
  const [leaderTitle, setLeaderTitle] = useState('');
  const [saving, setSaving] = useState(false);

  if (!user) {
    return <div className="p-6 text-[var(--color-text-secondary)]">Sign in to found a faction.</div>;
  }

  const found = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      let id = slugify(name);
      while (factions[id]) id = `${slugify(name)}-${Math.random().toString(36).slice(2, 6)}`;

      const batch = writeBatch(db);
      batch.set(doc(db, 'factions', id), {
        name: name.trim(),
        emoji: emoji.trim() || '🏳️',
        color,
        description: description.trim(),
        leaderTitle: leaderTitle.trim(),
        leaderId: user.uid,
        createdBy: user.uid,
        isMain: false,
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, 'users', user.uid), { factionId: id });
      await batch.commit();
      navigate(`/factions/${id}/lead`);
    } catch (error) {
      console.error('Error founding faction:', error);
      alert(`The faction could not be founded: ${error.message}`);
      setSaving(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-6 space-y-6">
      <Link to="/factions" className="inline-flex items-center gap-1 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
        <ArrowLeft size={16} /> All factions
      </Link>
      <div>
        <h1 className="font-display text-3xl font-bold text-[var(--color-text-primary)]">Found a Faction</h1>
        <p className="text-[var(--color-text-secondary)] mt-1">
          You will be its leader. You will also be responsible for whatever happens next.
        </p>
      </div>

      <form onSubmit={found} className="bg-[var(--color-sand-light)] border border-[var(--color-warm-gray-300)] rounded-lg p-4 space-y-4">
        <div className="grid grid-cols-[4rem_1fr_3.5rem] gap-2 items-end">
          <label className="block">
            <span className="text-sm font-medium">Emblem</span>
            <input value={emoji} onChange={(e) => setEmoji(e.target.value)} maxLength={4} className={`${inputClass} text-center text-xl`} />
          </label>
          <label className="block">
            <span className="text-sm font-medium">Name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} placeholder="The Frog People" className={inputClass} />
          </label>
          <label className="block">
            <span className="text-sm font-medium">Color</span>
            <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-full h-10 rounded-lg border border-[var(--color-warm-gray-300)]" />
          </label>
        </div>
        <label className="block">
          <span className="text-sm font-medium">Your title as leader</span>
          <input value={leaderTitle} onChange={(e) => setLeaderTitle(e.target.value)} maxLength={60} placeholder="High Croaker" className={inputClass} />
        </label>
        <label className="block">
          <span className="text-sm font-medium">What is this faction?</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            maxLength={600}
            placeholder="Believes frogs carry messages between the land and water."
            className={inputClass}
          />
        </label>
        <button
          type="submit"
          disabled={saving || !name.trim()}
          className="w-full bg-[var(--color-clay)] hover:bg-[var(--color-clay-dark)] text-white font-bold py-3 rounded-lg disabled:opacity-60"
        >
          {saving ? 'Raising the banner…' : 'Raise the banner'}
        </button>
      </form>
    </div>
  );
};

export default FoundFaction;
