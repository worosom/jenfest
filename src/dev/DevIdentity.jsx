import { createContext, useContext, useMemo, useState } from 'react';
import { PERSONAS } from './personas';

// Stands in for Auth0 when testing locally against the emulators.
// Exposes the same shape as useAuth0(), so useAuth works unchanged; a floating
// panel switches between test participants instead of a real Google sign-in.

const STORAGE_KEY = 'remquest_dev_persona';
const DevIdentityContext = createContext(null);

const toAuth0User = (persona) =>
  persona ? { sub: persona.uid, name: persona.displayName, nickname: persona.displayName, email: persona.email, picture: '' } : undefined;

export const DevIdentityProvider = ({ children }) => {
  const [uid, setUid] = useState(() => localStorage.getItem(STORAGE_KEY) || '');
  const persona = PERSONAS.find((p) => p.uid === uid) || null;

  const value = useMemo(() => {
    const signInAs = (nextUid) => {
      if (nextUid) localStorage.setItem(STORAGE_KEY, nextUid);
      else localStorage.removeItem(STORAGE_KEY);
      setUid(nextUid);
    };
    return {
      persona,
      signInAs,
      // useAuth0() shape
      user: toAuth0User(persona),
      isLoading: false,
      loginWithRedirect: async () => signInAs(PERSONAS[0].uid),
      logout: async () => signInAs(''),
      getAccessTokenSilently: async () => 'emulator',
    };
  }, [persona]);

  return <DevIdentityContext.Provider value={value}>{children}</DevIdentityContext.Provider>;
};

export const useDevIdentity = () => useContext(DevIdentityContext);

// The Auth emulator accepts unsigned custom tokens.
export const emulatorCustomToken = (auth0User) => {
  const encode = (obj) => btoa(JSON.stringify(obj)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  const now = Math.floor(Date.now() / 1000);
  return [
    encode({ alg: 'none', typ: 'JWT' }),
    encode({
      iss: 'emulator',
      sub: 'emulator',
      aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit',
      iat: now,
      exp: now + 3600,
      uid: auth0User.sub,
      claims: { email: auth0User.email },
    }),
    '',
  ].join('.');
};

export const DevPanel = () => {
  const { persona, signInAs } = useDevIdentity();
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-[calc(6rem+env(safe-area-inset-bottom))] left-2 z-[90] text-xs flex flex-col-reverse">
      <button
        onClick={() => setOpen((o) => !o)}
        className="bg-purple-700 text-white font-bold px-3 py-1.5 rounded-full shadow-lg opacity-90 hover:opacity-100"
        title="Local testing: switch participant"
      >
        🧪 {persona ? persona.displayName : 'Signed out'}
      </button>
      {open && (
        <div className="mb-1 bg-white rounded-lg shadow-xl border border-purple-300 overflow-hidden w-56">
          <div className="px-3 py-2 bg-purple-50 text-purple-900 font-semibold">Test as…</div>
          {PERSONAS.map((p) => (
            <button
              key={p.uid}
              onClick={() => {
                signInAs(p.uid);
                setOpen(false);
              }}
              className={`w-full text-left px-3 py-2 hover:bg-purple-50 ${p.uid === persona?.uid ? 'font-bold text-purple-800' : 'text-gray-800'}`}
            >
              {p.displayName}
              {p.questmaster && ' 👑'}
            </button>
          ))}
          <button
            onClick={() => {
              signInAs('');
              setOpen(false);
            }}
            className="w-full text-left px-3 py-2 border-t text-gray-500 hover:bg-purple-50"
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
};
