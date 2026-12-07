import { useState, useEffect, useRef } from "react";
import {
  Calendar,
  MapPin,
  Users,
  Trash2,
  Edit2,
  MessageCircle,
  X,
  ZoomIn,
} from "lucide-react";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { db } from "../config/firebase";
import { useJENbucks } from "../hooks/useJENbucks";
import ProfilePicture from "./ProfilePicture";
import PostRepliesModal from "./PostRepliesModal";
import AttendeesModal from "./AttendeesModal";
import PostFormModal from "./PostFormModal";
import ResponsiveImage from "./ResponsiveImage";
import ImageCarousel from "./ImageCarousel";

const Post = ({
  post,
  currentUserId,
  author,
  onViewUserProfile,
  onNavigateToMap,
  onDelete,
  onToggleRSVP,
  showEditDelete = true,
  compact = false, // When true, only show title (hide content, media)
  onClick, // Optional click handler for the entire post
}) => {
  const isOwner = post.authorId === currentUserId;
  const [showReplies, setShowReplies] = useState(false);
  const [showAttendees, setShowAttendees] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [replyCount, setReplyCount] = useState(0);
  const [showLightbox, setShowLightbox] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const { postReactions, userReactions, addReaction, burned } = useJENbucks();
  const touchStartX = useRef(null);
  const touchEndX = useRef(null);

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
      <div
        className={`bg-[var(--color-sand-light)] border border-[var(--color-warm-gray-300)] rounded-lg shadow-lg px-4 py-1 ${onClick ? "cursor-pointer hover:shadow-xl transition-shadow" : ""}`}
        onClick={onClick}
      >
        {/* Header with scheduled date/time and Location button */}
        <div className="flex items-start justify-between gap-2 my-2">
          {/* Scheduled date/time for activities */}
          {post.isActivity && post.scheduledAt ? (
            <div className="flex items-center gap-1 text-[var(--color-clay)] text-sm font-medium">
              <Calendar size={16} />
              <span>
                {post.scheduledAt.toDate().toLocaleDateString("en-US", {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </span>
            </div>
          ) : (
            <div></div>
          )}

          {/* Location button in top right */}
          {post.mapLocation && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onNavigateToMap?.(post.mapLocation, post.id);
              }}
              className="text-sm text-[var(--color-clay)] hover:text-[var(--color-clay-dark)] flex items-center gap-1 font-medium transition-colors flex-shrink-0"
            >
              <MapPin size={14} />
              <span>View location</span>
            </button>
          )}
        </div>

        {/* Title/Content */}
        <div className="mb-3">
          {post.title && (
            <h3 className="text-lg font-bold text-[var(--color-text-primary)] mb-2">
              {post.title}
            </h3>
          )}
          {!compact && (
            <p className="text-[var(--color-text-secondary)]">{post.content}</p>
          )}
        </div>

        {!compact && post.media && post.media.length > 0 && (
          <ImageCarousel
            images={post.media}
            onImageClick={(index) => {
              setLightboxIndex(index);
              setShowLightbox(true);
            }}
          />
        )}

        {/* Author info at bottom - only show if not compact */}
        {!compact && (
          <div className="flex items-center justify-between gap-2 py-2 border-t border-[var(--color-warm-gray-300)]">
            <div className="flex items-center gap-2">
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
                  {post.createdAt?.toDate().toLocaleString()}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {showEditDelete && isOwner && (
                <>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowEditModal(true);
                    }}
                    className="p-2 text-[var(--color-lake)] hover:bg-[var(--color-warm-gray-200)] rounded-lg transition-colors"
                    title="Edit post"
                  >
                    <Edit2 size={18} />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete?.(post.id);
                    }}
                    className="p-2 text-[var(--color-sunset-red)] hover:bg-[var(--color-warm-gray-200)] rounded-lg transition-colors"
                    title="Delete post"
                  >
                    <Trash2 size={18} />
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* Activity RSVP Section */}
        {post.isActivity && (
          <div className="flex items-center justify-between pt-3 mb-2 border-t border-[var(--color-warm-gray-300)]">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowAttendees(true);
              }}
              className="flex items-center gap-1 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-clay)] transition-colors font-medium"
            >
              <Users size={16} />
              <span>{post.attendees?.length || 0} attending</span>
            </button>
            <div className="flex items-center gap-2">
              {currentUserId && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleRSVP?.(post);
                  }}
                  className={`px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
                    post.attendees?.includes(currentUserId)
                      ? "bg-[var(--color-clay-light)] text-[var(--color-leather-dark)] hover:bg-[var(--color-clay)]"
                      : "bg-[var(--color-warm-gray-200)] text-[var(--color-text-secondary)] hover:bg-[var(--color-warm-gray-300)]"
                  }`}
                >
                  {post.attendees?.includes(currentUserId)
                    ? "Attending"
                    : "Join"}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Reply and JENbucks buttons (for all posts) */}
        {!compact && (
          <div className="flex items-center justify-between pt-3 mb-2 border-t border-[var(--color-warm-gray-300)]">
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
        )}
      </div>

      {/* Modals - Always rendered with the Post */}
      <PostRepliesModal
        isOpen={showReplies}
        onClose={() => setShowReplies(false)}
        post={post}
        onViewUserProfile={onViewUserProfile}
      />

      {post.isActivity && (
        <AttendeesModal
          isOpen={showAttendees}
          onClose={() => setShowAttendees(false)}
          attendees={post.attendees || []}
          activityTitle={post.title || post.content}
          onViewUserProfile={onViewUserProfile}
        />
      )}

      {showEditDelete && isOwner && (
        <PostFormModal
          isOpen={showEditModal}
          onClose={() => setShowEditModal(false)}
          post={post}
        />
      )}

      {/* Lightbox for full-size image */}
      {showLightbox && post.media && post.media.length > 0 && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-95 flex items-center justify-center z-50 p-4"
          onClick={() => setShowLightbox(false)}
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0].clientX;
          }}
          onTouchMove={(e) => {
            touchEndX.current = e.touches[0].clientX;
          }}
          onTouchEnd={() => {
            if (!touchStartX.current || !touchEndX.current) return;
            
            const distance = touchStartX.current - touchEndX.current;
            const minSwipeDistance = 50;
            
            if (Math.abs(distance) > minSwipeDistance) {
              if (distance > 0 && lightboxIndex < post.media.length - 1) {
                // Swiped left - go to next
                setLightboxIndex(prev => prev + 1);
              } else if (distance < 0 && lightboxIndex > 0) {
                // Swiped right - go to previous
                setLightboxIndex(prev => prev - 1);
              }
            }
            
            touchStartX.current = null;
            touchEndX.current = null;
          }}
        >
          <button
            onClick={() => setShowLightbox(false)}
            className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors z-10"
            title="Close"
          >
            <X size={24} />
          </button>
          
          {/* Image counter */}
          {post.media.length > 1 && (
            <div className="absolute top-4 left-1/2 transform -translate-x-1/2 px-4 py-2 bg-white/10 text-white rounded-full text-sm">
              {lightboxIndex + 1} / {post.media.length}
            </div>
          )}
          
          {/* Previous button */}
          {post.media.length > 1 && lightboxIndex > 0 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex(prev => prev - 1);
              }}
              className="absolute left-4 top-1/2 transform -translate-y-1/2 p-3 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors z-10"
              title="Previous"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6"></polyline>
              </svg>
            </button>
          )}
          
          {/* Next button */}
          {post.media.length > 1 && lightboxIndex < post.media.length - 1 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex(prev => prev + 1);
              }}
              className="absolute right-4 top-1/2 transform -translate-y-1/2 p-3 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors z-10"
              title="Next"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9 18 15 12 9 6"></polyline>
              </svg>
            </button>
          )}
          
          <div className="w-full h-full flex items-center justify-center">
            <ResponsiveImage
              src={post.media[lightboxIndex].url}
              alt={`Post media ${lightboxIndex + 1}`}
              className="max-w-full max-h-full object-contain"
              progressive={true}
              preferOriginal={true}
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}
    </>
  );
};

export default Post;