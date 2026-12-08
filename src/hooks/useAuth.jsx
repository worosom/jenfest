import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { doc, getDoc, setDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { signInWithCustomToken, signOut as firebaseSignOut } from 'firebase/auth';
import { db, auth, USE_EMULATORS } from '../config/firebase';
import { emulatorCustomToken, useDevIdentity } from '../dev/DevIdentity';

// Locally, a test-persona switcher stands in for Auth0 (see src/dev/DevIdentity.jsx)
const useIdentity = USE_EMULATORS ? useDevIdentity : useAuth0;

const AuthContext = createContext({});

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const { user: auth0User, isLoading, loginWithRedirect, logout: auth0Logout, getAccessTokenSilently } = useIdentity();
  const [userProfile, setUserProfile] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState(null);

  // Authenticate with Firebase using Auth0 token
  useEffect(() => {
    const authenticateWithFirebase = async () => {
      if (!auth0User) {
        setFirebaseUser(null);
        if (USE_EMULATORS) await firebaseSignOut(auth);
        return;
      }

      if (USE_EMULATORS) {
        try {
          await signInWithCustomToken(auth, emulatorCustomToken(auth0User));
          setFirebaseUser(auth.currentUser);
        } catch (error) {
          console.error('Error signing in to the Auth emulator:', error);
        }
        return;
      }

      try {
        // Get Auth0 access token
        const auth0Token = await getAccessTokenSilently();

        // Exchange for Firebase custom token
        const response = await fetch('/.netlify/functions/getFirebaseToken', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ auth0Token }),
        });

        if (!response.ok) {
          throw new Error('Failed to get Firebase token');
        }

        const { firebaseToken } = await response.json();

        // Sign in to Firebase with custom token
        await signInWithCustomToken(auth, firebaseToken);
        setFirebaseUser(auth.currentUser);
      } catch (error) {
        console.error('Error authenticating with Firebase:', error);
      }
    };

    authenticateWithFirebase();
  }, [auth0User, getAccessTokenSilently]);

  // Create a normalized user object that matches Firebase structure
  // Kept the same object while the same person is signed in, so listeners keyed on `user` don't
  // tear down and resubscribe every time auth state moves on
  const sub = auth0User?.sub;
  const name = auth0User?.name || auth0User?.nickname || 'Anonymous';
  const picture = auth0User?.picture || '';
  const email = auth0User?.email || '';
  const user = useMemo(
    () => (sub ? { uid: sub, displayName: name, photoURL: picture, email } : null),
    [sub, name, picture, email],
  );

  useEffect(() => {
    let unsubscribeProfile = null;
    
    const syncUserProfile = async () => {
      // Wait for both Auth0 user AND Firebase auth to be ready
      if (!user || !firebaseUser) {
        setUserProfile(null);
        if (unsubscribeProfile) {
          unsubscribeProfile();
          unsubscribeProfile = null;
        }
        return;
      }

      setSyncing(true);
      
      try {
        const userRef = doc(db, 'users', user.uid);
        
        // Check if profile exists
        const userSnap = await getDoc(userRef);
        
        if (!userSnap.exists()) {
          // Create new user profile
          const newProfile = {
            uid: user.uid,
            displayName: user.displayName,
            photoURL: user.photoURL,
            email: user.email,
            campLocation: null,
            bio: '',
            // Accounts from before RemQuest lack this, which is how the Jentrified badge knows them
            joinedIn: 'remquest',
            firstSeenAt: serverTimestamp(),
          };
          await setDoc(userRef, newProfile);
        }
        
        // Listen for profile updates in real-time
        unsubscribeProfile = onSnapshot(userRef, (doc) => {
          if (doc.exists()) {
            setUserProfile(doc.data());
          }
          setSyncing(false);
        });
      } catch (error) {
        console.error('Error syncing user profile:', error);
        setSyncing(false);
      }
    };

    syncUserProfile();

    return () => {
      if (unsubscribeProfile) {
        unsubscribeProfile();
      }
    };
  }, [user?.uid, firebaseUser]);

  const signInWithGoogle = async () => {
    try {
      await loginWithRedirect({
        authorizationParams: {
          connection: 'google-oauth2',
        },
      });
    } catch (error) {
      console.error('Error signing in with Google:', error);
      throw error;
    }
  };

  const signOut = async () => {
    try {
      await auth0Logout({
        logoutParams: {
          returnTo: window.location.origin,
        },
      });
    } catch (error) {
      console.error('Error signing out:', error);
      throw error;
    }
  };

  const value = {
    user,
    userProfile,
    // Only the first check of who you are holds the app back. Firebase sign-in and the profile
    // arrive after the app is already showing; waiting on them here unmounted everything and
    // flashed the loading screen a second time.
    loading: isLoading,
    profileLoading: syncing,
    // True once Firebase has signed in too, so reads that need it (like your own messages) can wait for it
    firebaseReady: !!firebaseUser,
    signInWithGoogle,
    signOut,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};