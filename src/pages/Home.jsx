import { useState, useEffect } from "react";
import {
  Routes,
  Route,
  Link,
  useNavigate,
  useLocation,
} from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useUnreadMessages } from "../hooks/useUnreadMessages";
import { useJENbucks } from "../hooks/useJENbucks";
import {
  Map,
  Calendar,
  User,
  LogOut,
  LogIn,
  Plus,
  Home as HomeIcon,
  Users,
  MessageCircle,
  HelpCircle,
  Shield,
  Crown,
  Feather,
  ScrollText,
} from "lucide-react";
import MapView from "./MapView";
import Feed from "./Feed";
import Schedule from "./Schedule";
import Profile from "./Profile";
import UsersDirectory from "./UsersDirectory";
import UserProfile from "./UserProfile";
import PostDetail from "./PostDetail";
import TermsOfService from "./TermsOfService";
import PrivacyPolicy from "./PrivacyPolicy";
import CookiePolicy from "./CookiePolicy";
import Factions from "./Factions";
import FactionDetail from "./FactionDetail";
import FactionLead from "./FactionLead";
import FoundFaction from "./FoundFaction";
import QuestmasterHall from "./QuestmasterHall";
import Quests from "./Quests";
import { useQuests } from "../hooks/useQuests";
import TheBurning from "../components/TheBurning";
import BadgeUnlocks from "../badges/BadgeUnlocks";
import { useRemQuest } from "../hooks/useRemQuest";
import PostFormModal from "../components/PostFormModal";
import LoginModal from "../components/LoginModal";
import DirectMessagesModal from "../components/DirectMessagesModal";
import WelcomeModal from "../components/HelpModal";
import AudioPlayer from "../components/AudioPlayer";
import OfflineIndicator from "../components/OfflineIndicator";

const Home = () => {
  const { user, signOut } = useAuth();
  const unreadCount = useUnreadMessages();
  const { balance, burned } = useJENbucks();
  const { isQuestmaster } = useRemQuest();
  const { toConfirm } = useQuests();
  const navigate = useNavigate();
  const location = useLocation();
  const [isCreatePostOpen, setIsCreatePostOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isMessagesOpen, setIsMessagesOpen] = useState(false);
  const [isWelcomeOpen, setIsWelcomeOpen] = useState(false);

  // Check if this is the user's first visit
  useEffect(() => {
    const hasVisited = localStorage.getItem("remquest_visited");
    if (!hasVisited) {
      setIsWelcomeOpen(true);
    }
  }, []);

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate("/");
    } catch (error) {
      console.error("Sign out error:", error);
    }
  };

  const handleProfileClick = () => {
    if (!user) {
      setIsLoginModalOpen(true);
    } else {
      navigate("/profile");
    }
  };

  const handleCreatePostClick = () => {
    if (!user) {
      setIsLoginModalOpen(true);
    } else {
      setIsCreatePostOpen(true);
    }
  };

  const handleLoginSuccess = () => {
    setIsLoginModalOpen(false);
  };

  const handleViewUserProfile = (userId) => {
    navigate(`/user/${userId}`);
  };

  // Check if we're on a legal page (hide nav/footer)
  const hideCreatePost =
    location.pathname === "/factions/new" ||
    location.pathname === "/questmaster" ||
    location.pathname === "/quests" ||
    location.pathname.endsWith("/lead");

  const isLegalPage =
    location.pathname === "/terms" ||
    location.pathname === "/privacy" ||
    location.pathname === "/cookies";
  const showCreatePost = !isLegalPage && !hideCreatePost;

  return (
    <div className="h-[100dvh] cloth-ground flex flex-col overflow-hidden">
      {/* Offline Indicator */}
      <OfflineIndicator />
      
      {/* Header */}
      {!isLegalPage && (
        <header className="wood flex-shrink-0 z-10 border-b-2 border-black/60 shadow-[0_4px_10px_rgba(0,0,0,0.55)] pt-[env(safe-area-inset-top)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
          <div className="max-w-7xl mx-auto px-3 py-3 flex items-center justify-between gap-2">
            <Link to="/" className="flex-shrink-0">
              <span className="font-display text-[1.15rem] min-[380px]:text-[1.35rem] sm:text-[1.7rem] gilt-text">
                RemQuest
              </span>
            </Link>

            {/* Audio Player */}
            <AudioPlayer src="/remfest_4.0_theme_song.m4a" />

            {user ? (
              <div className="flex items-center gap-0.5 sm:gap-2 flex-shrink-0">
                {/* JENbucks Balance, until The Burning */}
                {!burned && (
                  <div className="brass flex flex-shrink-0 whitespace-nowrap items-center gap-1 pl-1 pr-2.5 py-1 rounded-full font-bold text-sm">
                    <img src="/jenbucks.png" alt="JENbucks" className="w-5 h-5" />
                    <span>{balance}</span>
                  </div>
                )}

                {isQuestmaster && (
                  <Link
                    to="/questmaster"
                    className="p-1.5 sm:p-2 text-[var(--color-sunset-orange)] hover:bg-black/30 rounded-lg transition-colors"
                    title="Questmaster Hall"
                  >
                    <Crown size={20} />
                  </Link>
                )}
                
                <button
                  onClick={() => setIsWelcomeOpen(true)}
                  className="p-1.5 sm:p-2 text-[var(--color-sand)] hover:text-[var(--color-sand-light)] hover:bg-black/30 rounded-lg transition-colors flex items-center gap-2"
                  title="Help"
                >
                  <HelpCircle size={20} />
                  <span className="text-sm font-medium hidden sm:inline">
                    Help
                  </span>
                </button>
                <button
                  onClick={() => setIsMessagesOpen(true)}
                  className="p-1.5 sm:p-2 text-[var(--color-sand)] hover:text-[var(--color-sand-light)] hover:bg-black/30 rounded-lg transition-colors flex items-center gap-2 relative"
                  title="Messages"
                >
                  <MessageCircle size={20} />
                  <span className="text-sm font-medium hidden sm:inline">
                    Messages
                  </span>
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                      !
                    </span>
                  )}
                </button>
                <button
                  onClick={handleSignOut}
                  className="hidden sm:flex p-1.5 sm:p-2 text-[var(--color-sand)] hover:text-[var(--color-sand-light)] hover:bg-black/30 rounded-lg transition-colors items-center gap-2"
                  title="Sign Out"
                >
                  <LogOut size={20} />
                  <span className="text-sm font-medium hidden sm:inline">
                    Sign Out
                  </span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-0.5 sm:gap-2 flex-shrink-0">
                <button
                  onClick={() => setIsWelcomeOpen(true)}
                  className="p-1.5 sm:p-2 text-[var(--color-sand)] hover:text-[var(--color-sand-light)] hover:bg-black/30 rounded-lg transition-colors flex items-center gap-2"
                  title="Help"
                >
                  <HelpCircle size={20} />
                  <span className="text-sm font-medium hidden sm:inline">
                    Help
                  </span>
                </button>
                <button
                  onClick={() => setIsLoginModalOpen(true)}
                  className="p-1.5 sm:p-2 text-[var(--color-sunset-orange)] hover:text-[var(--color-sunset-pink)] hover:bg-black/30 rounded-lg transition-colors flex items-center gap-2"
                  title="Sign In"
                >
                  <LogIn size={20} />
                  <span className="text-sm font-medium hidden sm:inline">
                    Sign In
                  </span>
                </button>
              </div>
            )}
          </div>
        </header>
      )}

      {/* Main Content - Scrollable */}
      <div className="relative flex-1 min-h-0 flex flex-col">
      <main
        className={`on-cloth flex-1 overflow-y-auto overflow-x-hidden ${
          isLegalPage ? "pt-[env(safe-area-inset-top)]" : ""
        } ${
          // The feed and map size themselves to the screen; the feed pads its own list
          showCreatePost && !["/", "/map"].includes(location.pathname) ? "pb-24" : ""
        }`}
      >
        {/* Keep MapView mounted but hidden to preserve map state */}
        <div style={{ display: location.pathname === '/map' ? 'block' : 'none', height: '100%' }}>
          <MapView onViewUserProfile={handleViewUserProfile} />
        </div>
        
        <Routes>
          <Route
            path="/"
            element={
              <Feed
                onViewUserProfile={handleViewUserProfile}
                onNavigateToMap={(location, postId) =>
                  navigate("/map", {
                    state: {
                      centerLocation: location,
                      highlightMarkerId: postId ? `post-${postId}` : null,
                    },
                  })
                }
              />
            }
          />
          <Route
            path="/map"
            element={<div />}
          />
          <Route
            path="/schedule"
            element={<Schedule onViewUserProfile={handleViewUserProfile} />}
          />
          <Route
            path="/users"
            element={
              <UsersDirectory onViewUserProfile={handleViewUserProfile} />
            }
          />
          <Route
            path="/profile"
            element={
              user ? (
                <Profile
                  onNavigateToMap={(location) =>
                    navigate("/map", { state: { centerLocation: location } })
                  }
                />
              ) : (
                <Feed
                  onViewUserProfile={handleViewUserProfile}
                  onNavigateToMap={(location, postId) =>
                    navigate("/map", {
                      state: {
                        centerLocation: location,
                        highlightMarkerId: postId ? `post-${postId}` : null,
                      },
                    })
                  }
                />
              )
            }
          />
          <Route
            path="/user/:userId"
            element={
              <UserProfile
                onBack={() => navigate(-1)}
                onNavigateToMap={(location) =>
                  navigate("/map", { state: { centerLocation: location } })
                }
              />
            }
          />
          <Route path="/post/:postId" element={<PostDetail />} />
          <Route
            path="/terms"
            element={<TermsOfService onBack={() => navigate(-1)} />}
          />
          <Route
            path="/privacy"
            element={<PrivacyPolicy onBack={() => navigate(-1)} />}
          />
          <Route
            path="/cookies"
            element={<CookiePolicy onBack={() => navigate(-1)} />}
          />
          <Route path="/factions" element={<Factions />} />
          <Route path="/factions/new" element={<FoundFaction />} />
          <Route
            path="/factions/:factionId"
            element={<FactionDetail onViewUserProfile={handleViewUserProfile} />}
          />
          <Route path="/factions/:factionId/lead" element={<FactionLead />} />
          <Route path="/quests" element={<Quests onSignIn={() => setIsLoginModalOpen(true)} />} />
          <Route path="/questmaster" element={<QuestmasterHall />} />
          <Route path="/admin" element={<QuestmasterHall />} />
        </Routes>
      </main>

      {/* Floating Action Button (hidden on pages with their own primary action) */}
      {showCreatePost && (
        <button
          onClick={handleCreatePostClick}
          className="absolute bottom-3 right-4 wax-seal w-16 h-16 flex items-center justify-center z-20"
          title="Post a note"
          aria-label="Post a note"
        >
          <Feather size={26} />
        </button>
      )}
      </div>

      {/* Create Post Modal */}
      {user && (
        <PostFormModal
          isOpen={isCreatePostOpen}
          onClose={() => setIsCreatePostOpen(false)}
        />
      )}

      {/* Login Modal */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onSuccess={handleLoginSuccess}
      />

      {/* Direct Messages Modal */}
      {user && (
        <DirectMessagesModal
          isOpen={isMessagesOpen}
          onClose={() => setIsMessagesOpen(false)}
        />
      )}

      {/* The Burning: shown once to everyone after a Questmaster burns the JENbucks */}
      <TheBurning />
      <BadgeUnlocks />

      {/* Welcome Modal */}
      <WelcomeModal
        isOpen={isWelcomeOpen}
        onClose={() => {
          localStorage.setItem("remquest_visited", "true");
          setIsWelcomeOpen(false);
        }}
      />

      {/* Bottom Navigation - Fixed */}
      {!isLegalPage && (
        <nav className="wood border-t-2 border-black/60 shadow-[0_-4px_10px_rgba(0,0,0,0.5)] flex-shrink-0 pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
          <div className="max-w-7xl mx-auto px-1 sm:px-4">
            <div className="flex justify-around items-center h-16 gap-0.5">
              <NavButton
                to="/"
                icon={<HomeIcon size={24} />}
                label="Feed"
                active={location.pathname === "/"}
              />
              <NavButton
                to="/map"
                icon={<Map size={24} />}
                label="Map"
                active={location.pathname === "/map"}
              />
              <NavButton
                to="/schedule"
                icon={<Calendar size={24} />}
                label="Schedule"
                active={location.pathname === "/schedule"}
              />
              <NavButton
                to="/quests"
                icon={<ScrollText size={24} />}
                label="Quests"
                active={location.pathname === "/quests"}
                count={toConfirm.length}
              />
              <NavButton
                to="/factions"
                icon={<Shield size={24} />}
                label="Factions"
                active={location.pathname.startsWith("/factions")}
              />
              <NavButton
                to="/users"
                icon={<Users size={24} />}
                label="People"
                active={location.pathname === "/users"}
              />
              <NavButton
                onClick={handleProfileClick}
                icon={<User size={24} />}
                label="Profile"
                active={location.pathname === "/profile"}
              />
            </div>
          </div>

          {/* Footer Links */}
          <div className="hidden sm:block border-t border-[var(--color-leather)] py-1">
            <div className="flex justify-center gap-4 text-[.5rem] text-[var(--color-sand)]">
              <span className="hover:text-[var(--color-sand-light)] transition-colors">
                RemQuest 2027
              </span>
              <span className="text-[var(--color-warm-gray-500)]">|</span>
              <Link
                to="/terms"
                className="hover:text-[var(--color-sand-light)] transition-colors"
              >
                Terms
              </Link>
              <span className="text-[var(--color-warm-gray-500)]">|</span>
              <Link
                to="/privacy"
                className="hover:text-[var(--color-sand-light)] transition-colors"
              >
                Privacy
              </Link>
              <span className="text-[var(--color-warm-gray-500)]">|</span>
              <Link
                to="/cookies"
                className="hover:text-[var(--color-sand-light)] transition-colors"
              >
                Cookies
              </Link>
            </div>
          </div>
        </nav>
      )}
    </div>
  );
};

const NavButton = ({ to, onClick, icon, label, active, count = 0 }) => {
  if (onClick) {
    return (
      <button
        onClick={onClick}
        className={`flex-1 min-w-0 max-w-[6.5rem] flex flex-col items-center justify-center gap-1 px-0.5 sm:px-4 py-2 rounded-lg transition-colors ${
          active
            ? "brass"
            : "text-[var(--color-sand)] hover:text-[var(--color-sand-light)] hover:bg-black/25"
        }`}
      >
        {icon}
        <span className="text-[11px] tracking-[-0.02em] min-[400px]:tracking-normal min-[400px]:text-xs font-medium leading-tight truncate max-w-full">{label}</span>
      </button>
    );
  }

  return (
    <Link
      to={to}
      className={`flex-1 min-w-0 max-w-[6.5rem] flex flex-col items-center justify-center gap-1 px-0.5 sm:px-4 py-2 rounded-lg transition-colors ${
        active
          ? "brass"
          : "text-[var(--color-sand)] hover:text-[var(--color-sand-light)] hover:bg-black/25"
      }`}
      aria-label={count ? `${label}, ${count} waiting on you` : undefined}
    >
      <span className="relative">
        {icon}
        {count > 0 && (
          <span className="absolute -top-1.5 -right-2.5 min-w-[1.1rem] h-[1.1rem] px-1 rounded-full bg-[var(--color-sunset-red)] text-white text-[10px] font-bold leading-[1.1rem] text-center shadow">
            {count > 9 ? '9+' : count}
          </span>
        )}
      </span>
      <span className="text-[11px] tracking-[-0.02em] min-[400px]:tracking-normal min-[400px]:text-xs font-medium leading-tight truncate max-w-full">{label}</span>
    </Link>
  );
};

export default Home;