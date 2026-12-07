import { useEffect, useState, useRef } from 'react';
import Post from './Post';
import GamePost from './GamePost';

const BATCH_SIZE = 10; // Load 10 posts at a time

const VirtualizedPostsList = ({
  posts,
  currentUserId,
  users,
  onViewUserProfile,
  onNavigateToMap,
  onDelete,
  onToggleRSVP,
}) => {
  const containerRef = useRef(null);
  const [displayCount, setDisplayCount] = useState(BATCH_SIZE);

  // Reset display count when posts change (filter/sort)
  useEffect(() => {
    setDisplayCount(BATCH_SIZE);
    // Scroll to top when posts change
    if (containerRef.current) {
      containerRef.current.scrollTop = 0;
    }
  }, [posts]);

  // Handle scroll to load more posts
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = container;
      // Load more when scrolled to within 500px of bottom
      if (scrollHeight - scrollTop - clientHeight < 500) {
        setDisplayCount((prev) => Math.min(prev + BATCH_SIZE, posts.length));
      }
    };

    container.addEventListener('scroll', handleScroll);
    return () => container.removeEventListener('scroll', handleScroll);
  }, [posts.length]);

  const visiblePosts = posts.slice(0, displayCount);

  return (
    <div 
      ref={containerRef}
      className="h-full w-full overflow-y-auto pt-2 pb-24"
      style={{ scrollBehavior: 'smooth' }}
    >
      <div className="space-y-4">
        {visiblePosts.map((post, index) => {
          const author = users?.[post.authorId];
          const isGamePost = post.postType === 'game';

          return (
            <div key={post.id || index}>
              {isGamePost ? (
                <GamePost
                  post={post}
                  currentUserId={currentUserId}
                  author={author}
                  onViewUserProfile={onViewUserProfile}
                />
              ) : (
                <Post
                  post={post}
                  currentUserId={currentUserId}
                  author={author}
                  onViewUserProfile={onViewUserProfile}
                  onNavigateToMap={onNavigateToMap}
                  onDelete={onDelete}
                  onToggleRSVP={onToggleRSVP}
                  showEditDelete={true}
                />
              )}
            </div>
          );
        })}
        
        {/* Loading indicator */}
        {displayCount < posts.length && (
          <div className="flex justify-center py-4">
            <div className="text-[var(--color-text-light)] text-sm">
              Loading more posts...
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default VirtualizedPostsList;