import { useState, useRef, useEffect } from 'react';
import { publicStorageUrl } from "../utils/storageUrl";
import { ChevronLeft, ChevronRight, ZoomIn } from 'lucide-react';
import ResponsiveImage from './ResponsiveImage';

const ImageCarousel = ({ images, onImageClick }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const touchStartX = useRef(null);
  const touchEndX = useRef(null);

  if (!images || images.length === 0) return null;

  // Preload next 4 images for smoother navigation
  useEffect(() => {
    if (images.length <= 1) return;

    const imagesToPreload = [];
    for (let i = 1; i <= 4; i++) {
      const nextIndex = (currentIndex + i) % images.length;
      imagesToPreload.push(publicStorageUrl(images[nextIndex].url));
    }

    // Preload images
    imagesToPreload.forEach((url) => {
      const img = new Image();
      img.src = url;
    });
  }, [currentIndex, images]);

  // Single image - simple display
  if (images.length === 1) {
    return (
      <div className="relative rounded-lg overflow-hidden mb-3 group">
        <ResponsiveImage
          src={publicStorageUrl(images[0].url)}
          alt="Post media"
          className="w-full max-h-[400px] object-contain cursor-pointer"
          onClick={(e) => {
            e.stopPropagation();
            onImageClick?.(0);
          }}
        />
        <button
          onClick={(e) => {
            e.stopPropagation();
            onImageClick?.(0);
          }}
          className="absolute top-2 right-2 p-2 bg-black/50 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
          title="View full size"
        >
          <ZoomIn size={20} />
        </button>
      </div>
    );
  }

  // Multiple images - carousel
  const goToPrevious = (e) => {
    if (e) e.stopPropagation();
    setCurrentIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const goToNext = (e) => {
    if (e) e.stopPropagation();
    setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  const goToIndex = (e, index) => {
    e.stopPropagation();
    setCurrentIndex(index);
  };

  // Touch/swipe handlers
  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (!touchStartX.current || !touchEndX.current) return;

    const distance = touchStartX.current - touchEndX.current;
    const minSwipeDistance = 50; // Minimum distance for a swipe

    if (Math.abs(distance) > minSwipeDistance) {
      if (distance > 0) {
        // Swiped left - go to next image
        goToNext();
      } else {
        // Swiped right - go to previous image
        goToPrevious();
      }
    }

    // Reset
    touchStartX.current = null;
    touchEndX.current = null;
  };

  return (
    <div className="relative rounded-lg overflow-hidden mb-3 group">
      {/* Main Image */}
      <div 
        className="relative bg-black"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <ResponsiveImage
          src={publicStorageUrl(images[currentIndex].url)}
          alt={`Post media ${currentIndex + 1}`}
          className="w-full h-[400px] object-contain cursor-pointer"
          onClick={(e) => {
            e.stopPropagation();
            onImageClick?.(currentIndex);
          }}
        />
        
        {/* Zoom button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onImageClick?.(currentIndex);
          }}
          className="absolute top-2 right-2 p-2 bg-black/50 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity z-10"
          title="View full size"
        >
          <ZoomIn size={20} />
        </button>

        {/* Image counter */}
        <div className="absolute top-2 left-2 px-3 py-1 bg-black/50 text-white text-sm rounded-full">
          {currentIndex + 1} / {images.length}
        </div>

        {/* Left Arrow */}
        <button
          onClick={goToPrevious}
          className="absolute left-2 top-1/2 transform -translate-y-1/2 p-2 bg-black/50 hover:bg-black/70 text-white rounded-full transition-all opacity-0 group-hover:opacity-100"
          title="Previous image"
        >
          <ChevronLeft size={24} />
        </button>

        {/* Right Arrow */}
        <button
          onClick={goToNext}
          className="absolute right-2 top-1/2 transform -translate-y-1/2 p-2 bg-black/50 hover:bg-black/70 text-white rounded-full transition-all opacity-0 group-hover:opacity-100"
          title="Next image"
        >
          <ChevronRight size={24} />
        </button>
      </div>

      {/* Indicator Dots */}
      <div className="absolute bottom-3 left-1/2 transform -translate-x-1/2 flex gap-2 z-10">
        {images.map((_, index) => (
          <button
            key={index}
            onClick={(e) => goToIndex(e, index)}
            className={`w-2.5 h-2.5 rounded-full transition-all ${
              index === currentIndex
                ? 'bg-white w-6'
                : 'bg-white/50 hover:bg-white/75'
            }`}
            title={`Go to image ${index + 1}`}
          />
        ))}
      </div>
    </div>
  );
};

export default ImageCarousel;