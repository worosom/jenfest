import { useState, useEffect } from 'react';
import { getFirestore, doc, onSnapshot } from 'firebase/firestore';
import { Loader2 } from 'lucide-react';
import { publicStorageUrl } from '../utils/storageUrl';

/**
 * ResponsiveImage - Displays images with progressive loading and responsive sizes
 * 
 * This component automatically loads the appropriate image size based on viewport
 * and uses progressive loading (blur-up) for better UX.
 * 
 * According to the implementation guide, this component should:
 * - Extract the filename (without extension) from the URL to use as the imageId
 * - Fetch responsive variants from Firestore using the extracted imageId
 * - Handle the fallback logic internally when responsive images aren't available
 * - Support progressive loading from thumb -> large for better UX
 * 
 * @param {string} imageId - Optional Firestore document ID from 'images' collection
 * @param {string} src - Direct image URL (imageId will be extracted from this if not provided)
 * @param {string} alt - Alt text for accessibility
 * @param {string} className - Additional CSS classes
 * @param {boolean} progressive - Enable progressive loading (default: true)
 * @param {boolean} preferOriginal - Load original quality instead of large (for lightbox)
 * @param {function} onClick - Optional click handler
 */
const ResponsiveImage = ({ 
  imageId: providedImageId,
  src,
  alt, 
  className = '', 
  progressive = true,
  preferOriginal = false,
  onClick = null
}) => {
  const [imageUrls, setImageUrls] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentSrc, setCurrentSrc] = useState(null);
  const [aspectRatio, setAspectRatio] = useState(null);
  const [colorGrid, setColorGrid] = useState(null);
  const [intrinsicSize, setIntrinsicSize] = useState(null);

  // Extract imageId from URL if not provided
  const extractImageId = (url) => {
    if (!url) return null;
    try {
      // Extract filename from URL
      // Example: https://storage.googleapis.com/bucket/path/image123.jpg -> image123
        console.log(url)
      const urlPath = url.split('?')[0]; // Remove query params
      const filename = decodeURIComponent(urlPath.split('/').pop()).split('/').pop(); // Get last segment
      const filenameWithoutExt = filename.split('.')[0]; // Remove extension
      
      return filenameWithoutExt || null;
    } catch (err) {
      console.error('Error extracting imageId from URL:', err);
      return null;
    }
  };

  const imageId = providedImageId || extractImageId(src);
    console.log('imageId', imageId)

  // Immediately load the source image to get intrinsic dimensions
  useEffect(() => {
    if (!src) return;
    
    const img = new Image();
    img.onload = () => {
      const ratio = img.naturalWidth / img.naturalHeight;
      setIntrinsicSize({ width: img.naturalWidth, height: img.naturalHeight });
      if (!aspectRatio) {
        setAspectRatio(ratio);
      }
    };
    img.src = src;
  }, [src]);

  useEffect(() => {
    // If no imageId could be determined, use direct URL
    if (!imageId) {
      if (src) {
        setImageUrls({ original: publicStorageUrl(src) });
        setCurrentSrc(publicStorageUrl(src));
        setIsLoading(false);
      } else {
        setError('No image source provided');
        setIsLoading(false);
      }
      return;
    }

    // Fetch responsive images from Firestore
    const db = getFirestore();
    const docRef = doc(db, 'images', imageId);

    const unsubscribe = onSnapshot(
      docRef,
      (docSnap) => {
            console.log('data', docSnap)
        if (docSnap.exists()) {
          const data = docSnap.data();
          
          // Set aspect ratio and color grid if available
          if (data.aspectRatio) {
            setAspectRatio(data.aspectRatio);
          }
            if (data.colorGrid) {
                setColorGrid(data.colorGrid);
            }
          
          // Check if responsive images are available
          if (data.thumbUrl && data.mediumUrl && data.largeUrl) {
            const urls = {
              thumb: publicStorageUrl(data.thumbUrl),
              medium: publicStorageUrl(data.mediumUrl),
              large: publicStorageUrl(data.largeUrl),
              original: publicStorageUrl(data.originalUrl)
            };
            setImageUrls(urls);
            
            // Progressive loading: start with thumb, upgrade to large (or original if preferOriginal)
            if (progressive) {
              setCurrentSrc(urls.thumb);
              
              // Preload target image (large by default, original if preferOriginal)
              const img = new Image();
              const targetUrl = preferOriginal ? (urls.original || urls.large) : urls.large;
              img.onload = () => setCurrentSrc(targetUrl);
              img.onerror = () => setCurrentSrc(urls.large || urls.original); // Fallback
              img.src = targetUrl;
            } else {
              // Non-progressive: use large (or original if preferOriginal)
              const targetUrl = preferOriginal ? (urls.original || urls.large) : urls.large;
              setCurrentSrc(targetUrl);
            }
            
            setIsLoading(false);
          } else if (data.originalUrl || data.originalImageUrl) {
            // Fallback to original if responsive images not ready
            const originalUrl = publicStorageUrl(data.originalUrl || data.originalImageUrl);
            setImageUrls({ original: originalUrl });
            
            // Wait for image to load before hiding placeholder
            const img = new Image();
            img.onload = () => {
              setCurrentSrc(originalUrl);
              setIsLoading(false);
            };
            img.onerror = () => {
              setCurrentSrc(originalUrl);
              setIsLoading(false);
            };
            img.src = originalUrl;
          }
        } else {
          // Document doesn't exist, fallback to direct URL if provided
          if (src) {
            setImageUrls({ original: publicStorageUrl(src) });
            
            // Wait for image to load before hiding placeholder
            const img = new Image();
            img.onload = () => {
              setCurrentSrc(publicStorageUrl(src));
              setIsLoading(false);
            };
            img.onerror = () => {
              setCurrentSrc(publicStorageUrl(src));
              setIsLoading(false);
            };
            img.src = src;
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
          setImageUrls({ original: publicStorageUrl(src) });
          
          // Wait for image to load before hiding placeholder
          const img = new Image();
          img.onload = () => {
            setCurrentSrc(publicStorageUrl(src));
            setIsLoading(false);
          };
          img.onerror = () => {
            setCurrentSrc(publicStorageUrl(src));
            setIsLoading(false);
          };
          img.src = src;
        } else {
          setError(err.message);
          setIsLoading(false);
        }
      }
    );

    return () => unsubscribe();
  }, [imageId, src, progressive]);

  // Render color grid placeholder while loading (but not when showing thumbnail during progressive load)
  if (isLoading) {
    const containerStyle = aspectRatio ? { aspectRatio: aspectRatio.toString() } : {};
    
    if (colorGrid && colorGrid.length === 16 && aspectRatio) {
      // Render 4x4 color grid that mimics object-contain behavior
      return (
        <div className={`relative ${className}`} style={containerStyle} onClick={onClick}>
          <div className="w-full h-full flex items-center justify-center">
            <div 
              className="grid grid-cols-4 grid-rows-4 w-full max-h-full"
              style={containerStyle}
            >
              {colorGrid.map((color, idx) => (
                <div
                  key={idx}
                  style={{ backgroundColor: color }}
                  className="w-full h-full"
                />
              ))}
              <div className="absolute w-full h-full backdrop-blur-[50px]" />
            </div>
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
            <Loader2 className="w-8 h-8 text-white/80 animate-spin" />
          </div>
        </div>
      );
    }
    
    // Fallback to standard loading placeholder with aspect ratio preserved
    return (
      <div 
        className={`relative bg-[var(--color-warm-gray-200)] ${className}`}
        style={containerStyle}
      >
        <div className="absolute inset-0 flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-[var(--color-warm-gray-400)] animate-spin" />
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
  // However, if we're showing the original (e.g., in lightbox with preferOriginal), 
  // skip the picture element to avoid the browser selecting a smaller variant based on media queries
  if (imageUrls?.thumb && imageUrls?.medium && imageUrls?.large) {
    // Only bypass picture element if we explicitly want original quality
    if (preferOriginal && currentSrc === imageUrls.original) {
      return (
        <img
          src={currentSrc}
          alt={alt}
          className={className}
          loading="lazy"
          decoding="async"
          onClick={onClick}
        />
      );
    }
    
    // Otherwise use picture element with responsive sources
    // Let the browser select the appropriate source based on media queries
    // Use medium (800px) as default since most images are displayed at max 400-500px
    return (
      <picture onClick={onClick} className={onClick ? 'cursor-pointer' : ''}>
        <source
          srcSet={imageUrls.thumb}
          media="(max-width: 640px)"
          type="image/webp"
        />
        <source
          srcSet={imageUrls.medium}
          type="image/webp"
        />
        <img
          src={imageUrls.medium}
          alt={alt}
          className={className}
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
      src={currentSrc || publicStorageUrl(src)}
      alt={alt}
      className={className}
      loading="lazy"
      decoding="async"
      onClick={onClick}
    />
  );
};

export default ResponsiveImage;