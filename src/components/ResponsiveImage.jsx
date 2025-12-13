import { useState, useEffect } from 'react';
import { getFirestore, doc, onSnapshot } from 'firebase/firestore';

/**
 * ResponsiveImage - Displays images with progressive loading and responsive sizes
 * 
 * This component automatically loads the appropriate image size based on viewport
 * and uses progressive loading (blur-up) for better UX.
 * 
 * According to the implementation guide, this component should:
 * - Extract the filename (without extension) from the URL to use as the observationId
 * - Fetch responsive variants from Firestore using the extracted observationId
 * - Handle the fallback logic internally when responsive images aren't available
 * - Support progressive loading from thumb -> large for better UX
 * 
 * @param {string} observationId - Optional Firestore document ID from 'images' collection
 * @param {string} src - Direct image URL (observationId will be extracted from this if not provided)
 * @param {string} alt - Alt text for accessibility
 * @param {string} className - Additional CSS classes
 * @param {boolean} progressive - Enable progressive loading (default: true)
 * @param {function} onClick - Optional click handler
 */
const ResponsiveImage = ({ 
  observationId: providedObservationId,
  src,
  alt, 
  className = '', 
  progressive = true,
  onClick = null
}) => {
  const [imageUrls, setImageUrls] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentSrc, setCurrentSrc] = useState(null);

  // Extract observationId from URL if not provided
  const extractObservationId = (url) => {
    if (!url) return null;
    try {
      // Extract filename from URL
      // Example: https://storage.googleapis.com/bucket/path/image123.jpg -> image123
      const urlPath = url.split('?')[0]; // Remove query params
      const filename = urlPath.split('/').pop(); // Get last segment
      const filenameWithoutExt = filename.split('.')[0]; // Remove extension
      
      // Remove Firebase Storage prefixes if present (thumb_, medium_, large_, original_)
      const cleanFilename = filenameWithoutExt.replace(/^(thumb_|medium_|large_|original_)/, '');
      
      return cleanFilename || null;
    } catch (err) {
      console.error('Error extracting observationId from URL:', err);
      return null;
    }
  };

  const observationId = providedObservationId || extractObservationId(src);

  useEffect(() => {
    // If no observationId could be determined, use direct URL
    if (!observationId) {
      if (src) {
        setImageUrls({ original: src });
        setCurrentSrc(src);
        setIsLoading(false);
      } else {
        setError('No image source provided');
        setIsLoading(false);
      }
      return;
    }

    // Fetch responsive images from Firestore
    const db = getFirestore();
    const docRef = doc(db, 'images', observationId);

    const unsubscribe = onSnapshot(
      docRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          
          // Check if responsive images are available
          if (data.thumbUrl && data.mediumUrl && data.largeUrl) {
            const urls = {
              thumb: data.thumbUrl,
              medium: data.mediumUrl,
              large: data.largeUrl,
              original: data.originalUrl
            };
            setImageUrls(urls);
            
            // Progressive loading: start with thumb, upgrade to large
            if (progressive) {
              setCurrentSrc(urls.thumb);
              
              // Preload larger image
              const img = new Image();
              img.onload = () => setCurrentSrc(urls.large);
              img.onerror = () => setCurrentSrc(urls.original); // Fallback to original
              img.src = urls.large;
            } else {
              setCurrentSrc(urls.large);
            }
            
            setIsLoading(false);
          } else if (data.originalUrl || data.originalImageUrl) {
            // Fallback to original if responsive images not ready
            const originalUrl = data.originalUrl || data.originalImageUrl;
            setImageUrls({ original: originalUrl });
            setCurrentSrc(originalUrl);
            setIsLoading(false);
          }
        } else {
          // Document doesn't exist, fallback to direct URL if provided
          if (src) {
            setImageUrls({ original: src });
            setCurrentSrc(src);
            setIsLoading(false);
          } else {
            setError('Image not found');
            setIsLoading(false);
          }
        }
      },
      (err) => {
        console.error('Error loading responsive image:', err);
        // Fallback to direct URL on error
        if (src) {
          setImageUrls({ original: src });
          setCurrentSrc(src);
          setIsLoading(false);
        } else {
          setError(err.message);
          setIsLoading(false);
        }
      }
    );

    return () => unsubscribe();
  }, [observationId, src, progressive]);

  if (isLoading) {
    return (
      <div className={`animate-pulse bg-[var(--color-warm-gray-200)] ${className}`}>
        <div className="w-full h-full flex items-center justify-center text-[var(--color-text-light)]">
          Loading...
        </div>
      </div>
    );
  }

  if (error && !src) {
    return (
      <div className={`bg-[var(--color-sunset-red)] bg-opacity-10 border border-[var(--color-sunset-red)] p-4 text-[var(--color-sunset-red)] text-sm ${className}`}>
        Failed to load image: {error}
      </div>
    );
  }

  // If we have responsive images, use picture element for best browser support
  if (imageUrls?.thumb && imageUrls?.medium && imageUrls?.large) {
    return (
      <picture onClick={onClick} className={onClick ? 'cursor-pointer' : ''}>
        <source
          srcSet={imageUrls.large}
          media="(min-width: 1200px)"
          type="image/webp"
        />
        <source
          srcSet={imageUrls.medium}
          media="(min-width: 768px)"
          type="image/webp"
        />
        <source
          srcSet={imageUrls.thumb}
          media="(max-width: 767px)"
          type="image/webp"
        />
        <img
          src={currentSrc || imageUrls.original}
          alt={alt}
          className={`${className} ${progressive && currentSrc === imageUrls.thumb ? 'blur-sm transition-all duration-300' : ''}`}
          loading="lazy"
          decoding="async"
          onError={(e) => {
            // Fallback to original if WebP fails
            if (imageUrls.original) {
              e.target.src = imageUrls.original;
            }
          }}
        />
      </picture>
    );
  }

  // Fallback to simple img tag
  return (
    <img
      src={currentSrc || src}
      alt={alt}
      className={className}
      loading="lazy"
      decoding="async"
      onClick={onClick}
    />
  );
};

export default ResponsiveImage;