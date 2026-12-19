import { BrowserRouter } from 'react-router-dom';
import { Auth0Provider } from '@auth0/auth0-react';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { UsersProvider } from './hooks/useUsers';
import { JENbucksProvider } from './hooks/useJENbucks';
import { RemQuestProvider } from './hooks/useRemQuest';
import { QuestsProvider } from './hooks/useQuests';
import ErrorBoundary from './components/ErrorBoundary';
import Home from './pages/Home';
import { USE_EMULATORS } from './config/firebase';
import { DevIdentityProvider, DevPanel } from './dev/DevIdentity';

function AppContent() {
  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center cloth-ground">
        <div className="font-display text-4xl gilt-text animate-pulse">RemQuest</div>
      </div>
    );
  }

  return <Home />;
}

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <IdentityProvider>
          <AuthProvider>
            <UsersProvider>
              <JENbucksWrapper>
                <AppContent />
              </JENbucksWrapper>
            </UsersProvider>
          </AuthProvider>
        </IdentityProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

// Auth0 in production; locally, a test-persona switcher (npm run dev:local)
function IdentityProvider({ children }) {
  if (USE_EMULATORS) {
    return (
      <DevIdentityProvider>
        {children}
        <DevPanel />
      </DevIdentityProvider>
    );
  }
  return (
    <Auth0Provider
      domain={import.meta.env.VITE_AUTH0_DOMAIN}
      clientId={import.meta.env.VITE_AUTH0_CLIENT_ID}
      authorizationParams={{
        redirect_uri: window.location.origin,
      }}
      cacheLocation="localstorage"
    >
      {children}
    </Auth0Provider>
  );
}

function JENbucksWrapper({ children }) {
  const { user } = useAuth();
  return (
    <RemQuestProvider user={user}>
      <QuestsProvider user={user}>
        <JENbucksProvider user={user}>
          {children}
        </JENbucksProvider>
      </QuestsProvider>
    </RemQuestProvider>
  );
}

export default App;