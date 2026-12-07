import { useState, useEffect, lazy, Suspense } from "react";
import { MessageCircle, Gamepad2, Maximize2, X } from "lucide-react";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { db } from "../config/firebase";
import { useJENbucks } from "../hooks/useJENbucks";
import ProfilePicture from "./ProfilePicture";
import PostRepliesModal from "./PostRepliesModal";

const RemSweeper = lazy(() => import("../games/remsweeper/RemSweeper"));

// A few lids lifted, to show what the game looks like before you open it
const SWEEPER_PREVIEW = [
  "t", "t", "1", "", "", "1", "t",
  "t", "e", "2", "", "1", "3", "t",
  "t", "t", "2", "1", "2", "e", "t",
];

const GamePost = ({ post, currentUserId, author, onViewUserProfile }) => {
  const [showReplies, setShowReplies] = useState(false);
  const [replyCount, setReplyCount] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const isRemSweeper = post.gameType === "remsweeper";
  const { postReactions, userReactions, addReaction, burned } = useJENbucks();

  // Listen to reply count in real-time
  useEffect(() => {
    if (!post?.id) return;

    const repliesRef = collection(db, "replies");
    const q = query(repliesRef, where("postId", "==", post.id));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setReplyCount(snapshot.size);
      },
      (error) => {
        console.error("Error listening to reply count:", error);
      },
    );

    return () => unsubscribe();
  }, [post?.id]);

  return (
    <>
      <div className="vellum nailed rounded-sm shadow-[0_6px_14px_-4px_rgba(0,0,0,0.6)] px-4 pt-7 pb-4">
        {/* Game Badge */}
        <div className="flex items-center gap-2 mb-3">
          <div className="bg-[var(--color-sunset-orange)] text-white px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
            <Gamepad2 size={14} />
            GAME
          </div>
        </div>

        {/* Title */}
        {post.title && (
          <h3 className="text-lg font-bold text-[var(--color-text-primary)] mb-2">
            {post.title}
          </h3>
        )}

        {/* Content */}
        {post.content && (
          <p className="text-[var(--color-text-secondary)] mb-3">
            {post.content}
          </p>
        )}

        {/* Iframe Container - Responsive */}
        {post.gameType === "iframe" && post.iframeUrl && (
          <div className="my-4">
            <div
              className="relative w-full bg-white rounded-lg overflow-hidden"
              style={{
                paddingBottom: `${((post.iframeHeight || 500) / (post.iframeWidth || 500)) * 100}%`,
                maxWidth: `${post.iframeWidth || 500}px`,
                margin: "0 auto",
              }}
            >
              <iframe
                className="absolute top-0 left-0 w-full h-full"
                style={{
                  border: "3px solid black",
                }}
                frameBorder="0"
                src={post.iframeUrl}
                title={post.title || "Game"}
              />
            </div>
          </div>
        )}

        {isRemSweeper && (
          <div className="my-4 flex flex-col items-center gap-4">
            <button
              onClick={() => setIsPlaying(true)}
              aria-label="Play RemSweeper"
              className="rs-board"
              style={{ "--cols": 7, "--rows": 3, "--cell": "2.1rem" }}
            >
              {SWEEPER_PREVIEW.map((v, i) => (
                <span
                  key={i}
                  className={`rs-cell ${v === "t" || v === "e" ? "rs-tile" : "rs-ground"}`}
                  style={{ "--grain": `${(i * 37) % 280}px ${(i * 61) % 280}px` }}
                >
                  <span className="rs-face" data-n={/[1-8]/.test(v) ? v : undefined}>
                    {v === "e" ? (
                      <span className="rs-mark wax-seal">
                        <svg viewBox="0 0 24 24" className="w-[62%] h-[62%]" aria-hidden="true">
                          <path d="M2 12c2.8-4.4 6.2-6.6 10-6.6S19.2 7.6 22 12c-2.8 4.4-6.2 6.6-10 6.6S4.8 16.4 2 12Z" fill="none" stroke="currentColor" strokeWidth="2" />
                          <circle cx="12" cy="12" r="3.2" fill="currentColor" />
                        </svg>
                      </span>
                    ) : /[1-8]/.test(v) ? v : null}
                  </span>
                </span>
              ))}
            </button>
            <button
              onClick={() => setIsPlaying(true)}
              className="iron rounded-lg py-2.5 font-bold"
            >
              Play RemSweeper
            </button>
          </div>
        )}

        {/* Author info and Fullscreen button at bottom */}
        <div className="flex items-center justify-between gap-2 py-2 border-t border-[var(--color-warm-gray-300)] mt-3">
          <div className="flex items-center gap-2">
            {author && (
              <>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onViewUserProfile?.(post.authorId);
                  }}
                  className="flex-shrink-0"
                >
                  <ProfilePicture
                    src={author?.photoURL}
                    alt={author?.displayName || "User"}
                    size="sm"
                  />
                </button>
                <div className="flex flex-col">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onViewUserProfile?.(post.authorId);
                    }}
                    className="text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-clay)] transition-colors font-medium text-left"
                  >
                    {author?.displayName || "Anonymous"}
                  </button>
                  <p className="text-xs text-[var(--color-text-light)]">
                    {post.createdAt?.toLocaleString?.() || ""}
                  </p>
                </div>
              </>
            )}
            {!author && post.authorId === "system" && (
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-[var(--color-clay)] rounded-full flex items-center justify-center">
                  <Gamepad2 size={16} className="text-white" />
                </div>
                <div className="flex flex-col">
                  <span className="text-xs text-[var(--color-text-secondary)] font-medium">
                    RemQuest Esports™
                  </span>
                  <p className="text-xs text-[var(--color-text-light)]">
                    {post.createdAt?.toLocaleDateString?.() || ""}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Fullscreen Button */}
          {post.gameType === "iframe" && post.iframeUrl && (
            <button
              onClick={() => setIsFullscreen(true)}
              className="flex items-center gap-1 px-3 py-2 iron rounded-lg hover:bg-[var(--color-clay-dark)] transition-colors text-sm font-medium"
              title="Play fullscreen"
            >
              <Maximize2 size={16} />
              Fullscreen
            </button>
          )}
        </div>

        {/* Reply and JENbucks buttons */}
        <div className="flex items-center justify-between pt-3 border-t border-[var(--color-warm-gray-300)]">
          {/* JENbucks Reaction */}
          {burned ? (
              <span />
            ) : (
            <button
            onClick={(e) => {
              e.stopPropagation();
              addReaction(post.id, post.authorId);
            }}
            className="flex items-center gap-1.5 px-2 py-1.5 bg-[var(--color-sunset-orange)] text-white hover:bg-[var(--color-sunset-orange)]/90 rounded-lg transition-colors font-medium"
            title="React with JENbucks"
          >
            <img src="/jenbucks.png" alt="JENbucks" className="w-5 h-5" />
            <span className="text-sm">
              {postReactions[post.id] || 0}
            </span>
            {userReactions[post.id] > 0 && (
              <span className="text-xs opacity-80">
                (You: {userReactions[post.id]})
              </span>
            )}
          </button>
            )}

          {/* Replies */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowReplies(true);
            }}
            className="flex items-center gap-1 px-3 py-2 text-[var(--color-clay)] hover:bg-[var(--color-warm-gray-200)] rounded-lg transition-colors"
            title="View replies"
          >
            <MessageCircle size={18} />
            {replyCount > 0 && (
              <span className="text-xs font-semibold">{replyCount}</span>
            )}
          </button>
        </div>
      </div>

      {/* Modals */}
      <PostRepliesModal
        isOpen={showReplies}
        onClose={() => setShowReplies(false)}
        post={post}
        onViewUserProfile={onViewUserProfile}
      />

      {isPlaying && (
        <Suspense fallback={null}>
          <RemSweeper onClose={() => setIsPlaying(false)} />
        </Suspense>
      )}

      {/* Fullscreen Modal */}
      {isFullscreen && post.gameType === "iframe" && post.iframeUrl && (
        <div className="fixed inset-0 bg-black bg-opacity-95 flex items-center justify-center z-50 p-4">
          <div className="relative w-full h-full max-w-7xl max-h-[90dvh] flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white">
                {post.title || "Game"}
              </h2>
              <button
                onClick={() => setIsFullscreen(false)}
                className="p-2 iron rounded-full hover:bg-[var(--color-clay-dark)] transition-colors"
                title="Close fullscreen"
              >
                <X size={24} />
              </button>
            </div>

            {/* Game Container */}
            <div className="flex-1 bg-white rounded-lg overflow-hidden">
              <iframe
                className="w-full h-full"
                style={{
                  border: "none",
                }}
                frameBorder="0"
                src={post.iframeUrl}
                title={post.title || "Game"}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default GamePost;