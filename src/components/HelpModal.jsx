import { Link } from "react-router-dom";
import {
  X,
  Flame,
  Wrench,
  Sparkles,
  Calendar,
  Camera,
  MessageSquare,
  MapPin,
  Smartphone,
  Share,
  Shield,
  ScrollText,
  Wand2,
  Eye,
  Coins,
  KeyRound,
} from "lucide-react";
import { useJENbucks } from "../hooks/useJENbucks";
import { Ribbon } from "./Heraldry";

// The RemQuest Beginner's Guide, as written.
const BEGINNERS_GUIDE = [
  {
    icon: Shield,
    title: "Factions",
    text: "RemQuest is divided into factions, each with its own culture, territory, currency, traditions, beliefs, items, allies, and enemies. Visit other factions. Trade with them. Help them. Spy on them. Befriend them. Rival them.",
  },
  {
    icon: ScrollText,
    title: "Quests",
    text: "Quests are missions you can receive from faction leaders, the Questmaster, other players, hidden locations, or strange encounters. Some are important. Some are useful. Some are ridiculous. How you complete them is often up to you.",
  },
  {
    icon: Sparkles,
    title: "Character Cards",
    text: "Character Cards are smaller directions or suggestions. They might tell you to find someone, go somewhere, behave strangely, investigate something, help someone, or cause a little trouble. Follow them however you interpret them.",
  },
  {
    icon: Wand2,
    title: "Spells",
    text: "Spells can affect players, objects, quests, factions, and the world around you. Spells can be bought, traded, discovered, gifted, or earned. If someone casts a spell on you, play along.",
  },
  {
    icon: Eye,
    title: "Prophecies",
    text: "Prophecies predict things that may happen during RemQuest. They may be true. They may be false. They may contradict each other. You may accidentally fulfill one.",
  },
  {
    icon: Coins,
    title: "Trade",
    text: "Coins, items, favors, information, spells, food, services, and secrets may all have value. Not every faction wants the same things. If you need something, find out who has it.",
  },
  {
    icon: KeyRound,
    title: "The World",
    text: "There are relics, shrines, markets, secrets, religions, laws, rumors, hidden objects, mysteries, mailboxes, strange characters, and places worth exploring. Not everything will be explained to you. Ask questions.",
  },
];

const HelpModal = ({ isOpen, onClose }) => {
  const { burned } = useJENbucks();
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/75 flex items-center justify-center z-50 p-4">
      <div className="max-w-2xl w-full flex flex-col drop-shadow-[0_20px_30px_rgba(0,0,0,0.7)]">
      <div className="scroll-roll" aria-hidden="true" />
      <div className="scroll-sheet vellum relative overflow-y-auto">
        {/* The Chronicles tapestry */}
        <div className="relative">
          <img
            src="/textures/tapestry.webp"
            alt="The Chronicles of RemFest tapestry, showing the four Ages of RemFest"
            className="w-full h-64 object-cover object-top"
          />
          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-b from-transparent to-[#e6d8bb]" />
          <button
            onClick={onClose}
            aria-label="Close"
            className="absolute top-3 right-3 w-10 h-10 rounded-full flex items-center justify-center bg-black/65 text-[var(--color-sand-light)] hover:bg-black/80"
          >
            <X size={22} />
          </button>
        </div>
        <div className="-mt-6 relative px-6">
          <Ribbon as="h1">Welcome to RemQuest</Ribbon>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Beginner's Guide */}
          <div className="space-y-4">
            <div>
              <h2 className="font-heading text-2xl text-[var(--color-text-primary)]">
                A Beginner's Guide
              </h2>
              <p className="drop-cap text-[var(--color-text-secondary)] mt-2">
                RemQuest is a living game happening throughout RemFest. There is
                no single goal, no correct way to play, and you do not need to
                understand everything. Explore. Participate. Make things happen.
              </p>
            </div>
            {BEGINNERS_GUIDE.map(({ icon, title, text }) => {
              const Icon = icon;
              return (
              <div key={title} className="flex items-start gap-3">
                <Icon size={20} className="text-[var(--color-clay)] mt-0.5 flex-shrink-0" />
                <p className="text-[var(--color-text-secondary)] text-sm">
                  <strong className="text-[var(--color-text-primary)]">{title}:</strong>{" "}
                  {text}
                </p>
              </div>
              );
            })}
            <div className="vellum flourished rounded-sm px-6 py-5 space-y-1 text-center">
              <h3 className="font-heading text-lg text-[var(--color-text-primary)]">
                The Most Important Rule
              </h3>
              <p className="text-[var(--color-text-secondary)] text-sm">
                You do not have to "win" RemQuest. Participate as much or as
                little as you want. Be creative. Play along. Don't genuinely
                fuck with someone else's weekend.
              </p>
              <p className="text-[var(--color-text-secondary)] text-sm">
                And if you don't know what you're supposed to be doing…{" "}
                <strong>Good.</strong>
              </p>
            </div>
          </div>

          {/* Core Guidelines */}
          <div className="ornament-top">
            <h2 className="font-heading text-2xl text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
              <Sparkles size={28} className="text-[var(--color-clay)]" />
              Core Guidelines
            </h2>

            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
                  <Flame size={18} className="text-red-600" />
                </div>
                <div>
                  <h3 className="font-bold text-[var(--color-text-primary)] mb-1">
                    Don't Make Fire
                  </h3>
                  <p className="text-[var(--color-text-secondary)] text-sm">
                    Fire safety is everyone's responsibility. Follow all fire
                    guidelines.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
                  <Wrench size={18} className="text-orange-600" />
                </div>
                <div>
                  <h3 className="font-bold text-[var(--color-text-primary)] mb-1">
                    Don't Break Stuff
                  </h3>
                  <p className="text-[var(--color-text-secondary)] text-sm">
                    Respect everyone's property and the shared spaces we enjoy.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                  <Sparkles size={18} className="text-green-600" />
                </div>
                <div>
                  <h3 className="font-bold text-[var(--color-text-primary)] mb-1 uppercase">
                    Leave It Better Than You Found It
                  </h3>
                  <p className="text-[var(--color-text-secondary)] text-sm">
                    This is the golden rule. Clean up after yourself and help
                    maintain our beautiful space.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* How to Get There */}
          <div className="ornament-top">
            <h2 className="font-heading text-2xl text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
              <MapPin size={28} className="text-[var(--color-sunset-orange)]" />
              How to Get There
            </h2>

            <div className="space-y-4">
              <p className="text-[var(--color-text-primary)] text-lg text-center font-semibold">
                1293 County Road 207, Giddings, TX 78942, United States
              </p>

              <a
                href="https://www.google.com/maps/search/?api=1&query=1293+County+Road+207,+Giddings,+TX+78942,+United+States"
                target="_blank"
                rel="noopener noreferrer"
                className="flex justify-center items-center hover:opacity-80 transition-opacity"
              >
                <img
                  width="100"
                  height="100"
                  src="https://img.icons8.com/plasticine/100/google-maps.png"
                  alt="Open in Google Maps"
                />
              </a>
            </div>
          </div>

          {/* App Features */}
          <div className="ornament-top">
            <h2 className="font-heading text-2xl text-[var(--color-text-primary)] mb-4">
              How to Use This App
            </h2>

            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <MessageSquare
                  size={20}
                  className="text-[var(--color-clay)] mt-0.5 flex-shrink-0"
                />
                <div>
                  <p className="text-[var(--color-text-secondary)] text-sm">
                    <strong className="text-[var(--color-text-primary)]">
                      Post Anything:
                    </strong>{" "}
                    Share your thoughts, funnies, photos, or whatever's on your
                    mind. Anyone can post!
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Calendar
                  size={20}
                  className="text-[var(--color-clay)] mt-0.5 flex-shrink-0"
                />
                <div>
                  <p className="text-[var(--color-text-secondary)] text-sm">
                    <strong className="text-[var(--color-text-primary)]">
                      Create Activities:
                    </strong>{" "}
                    Planning something at your camp or a shared space? Post it
                    as an activity so others can find it and RSVP!
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Camera
                  size={20}
                  className="text-[var(--color-clay)] mt-0.5 flex-shrink-0"
                />
                <div>
                  <p className="text-[var(--color-text-secondary)] text-sm">
                    <strong className="text-[var(--color-text-primary)]">
                      Share Photos:
                    </strong>{" "}
                    Capture the memories! Share photos of the festival, your
                    camp, activities, or anything fun.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin
                  size={20}
                  className="text-[var(--color-clay)] mt-0.5 flex-shrink-0"
                />
                <div>
                  <p className="text-[var(--color-text-secondary)] text-sm">
                    <strong className="text-[var(--color-text-primary)]">
                      Tag Locations:
                    </strong>{" "}
                    Set your camp location on the map and tag activities with
                    map locations so people can find you!
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MessageSquare
                  size={20}
                  className="text-[var(--color-clay)] mt-0.5 flex-shrink-0"
                />
                <div>
                  <p className="text-[var(--color-text-secondary)] text-sm">
                    <strong className="text-[var(--color-text-primary)]">
                      Connect with Others:
                    </strong>{" "}
                    Visit profiles, send direct messages, and reply to posts.
                    Build the community!
                  </p>
                </div>
              </div>

              {!burned && (
              <div className="flex items-start gap-3">
                <img src="/jenbucks.png" alt="JENbucks" className="w-5 h-5 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-[var(--color-text-secondary)] text-sm">
                    <strong className="text-[var(--color-text-primary)]">
                      React with JENbucks:
                    </strong>{" "}
                    Everyone starts with 500 JENbucks! React to posts you love by spending JENbucks. 
                    Post authors earn the JENbucks spent on their posts. Use them wisely!
                  </p>
                </div>
              </div>
              )}
            </div>
          </div>

          {/* Community Spirit */}
          <div className="wood rounded-sm p-6 text-center shadow-md">
            <h2 className="font-heading text-xl mb-3">The Spirit of RemFest</h2>
            <p className="text-lg leading-relaxed opacity-95 font-semibold">
              No Narcs. No Quads.
            </p>
          </div>

          {/* Add to Home Screen Instructions */}
          <div className="ornament-top">
            <h2 className="font-heading text-xl text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
              <Smartphone size={24} className="text-[var(--color-clay)]" />
              Add to Home Screen
            </h2>

            <p className="text-[var(--color-text-secondary)] text-sm mb-4">
              For the best experience, add RemQuest to your phone's home screen
              for quick access:
            </p>

            <div className="space-y-4">
              {/* iOS Instructions */}
              <div className="vellum rounded-lg p-4">
                <h3 className="font-bold text-[var(--color-text-primary)] mb-2 flex items-center gap-2">
                  <span>📱</span> iPhone/iPad (Safari)
                </h3>
                <ol className="text-[var(--color-text-secondary)] text-sm space-y-1 list-decimal list-inside">
                  <li>
                    Tap the <Share size={14} className="inline" /> Share button
                    at the bottom
                  </li>
                  <li>Scroll down and tap "Add to Home Screen"</li>
                  <li>Tap "Add" in the top right</li>
                </ol>
              </div>

              {/* Android Instructions */}
              <div className="vellum rounded-lg p-4">
                <h3 className="font-bold text-[var(--color-text-primary)] mb-2 flex items-center gap-2">
                  <span>🤖</span> Android (Chrome)
                </h3>
                <ol className="text-[var(--color-text-secondary)] text-sm space-y-1 list-decimal list-inside">
                  <li>Tap the ⋮ menu button in the top right</li>
                  <li>Tap "Add to Home screen" or "Install app"</li>
                  <li>Tap "Add" or "Install"</li>
                </ol>
              </div>
            </div>
          </div>

          {/* Close Button */}
          <button
            onClick={onClose}
            className="w-full iron font-bold py-4 rounded-md text-lg"
          >
            Got it
          </button>

          {/* Legal links live here on phones, where the footer row is hidden */}
          <div className="flex justify-center gap-5 text-sm text-[var(--color-text-light)]">
            <Link to="/terms" onClick={onClose} className="hit underline">Terms</Link>
            <Link to="/privacy" onClick={onClose} className="hit underline">Privacy</Link>
            <Link to="/cookies" onClick={onClose} className="hit underline">Cookies</Link>
          </div>
        </div>
      </div>
      <div className="scroll-roll" aria-hidden="true" />
      </div>
    </div>
  );
};

export default HelpModal;
