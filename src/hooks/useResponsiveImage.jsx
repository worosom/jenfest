import { useState, useEffect } from 'react';
import { getFirestore, doc, onSnapshot, setDoc } from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';

/**
 * useResponsiveImage - Hook for uploading and subscribing to responsive image processing
 * 
 * This hook handles the entire lifecycle of responsive images:
 * 1. Upload original image to Firebase Storage
 * 2. Listen for Cloud Function to process and generate variants
 * 3. Return URLs when ready
 */
export const useResponsiveImage = () => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [error, setError] = useState(null);

  /**
   * Upload an image and wait for processing
   * 
   * @param {File} file - Image file to upload
   * @param {Object} metadata - Additional metadata to store with image
   * @param {string} storagePath - Storage path (default: 'posts')
   * @returns {Promise<Object>} - { id, urls: { thumb, medium, large, original } }
   */
  const uploadImage = async (file, metadata = {}, storagePath = 'posts') => {
    setIsUploading(true);
    setUploadProgress('Uploading...');
    setError(null);

    try {
      // Generate unique ID (replace slashes to avoid invalid Firestore path)
      const safeStoragePath = storagePath.replace(/\//g, '_');
      const fileId = `${safeStoragePath}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const ext = file.name.split('.').pop();
      const fileName = `${fileId}.${ext}`;

      // Upload to Storage
      const storage = getStorage();
      const storageRef = ref(storage, `${storagePath}/${fileName}`);
      await uploadBytes(storageRef, file);
      
      const originalUrl = await getDownloadURL(storageRef);
      setUploadProgress('Processing...');

      // Create initial Firestore document for metadata
      const db = getFirestore();
      const docRef = doc(db, 'images', fileId);
      await setDoc(docRef, {
        originalFilePath: `${storagePath}/${fileName}`,
        originalImageUrl: originalUrl,
        uploadedAt: new Date(),
        ...metadata,
        status: 'processing'
      }, { merge: true });

      // Wait for Cloud Function to process (with timeout)
      const result = await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          unsubscribe();
          // If processing times out, still return original URL
          resolve({
            id: fileId,
            urls: {
              original: originalUrl
            },
            timeout: true
          });
        }, 5000); // 5 second timeout (Cloud Function not deployed, fail fast)

        const unsubscribe = onSnapshot(
          docRef,
          (docSnap) => {
            if (docSnap.exists()) {
              const data = docSnap.data();
              
              // Check if all responsive variants are ready
              if (data.thumbUrl && data.mediumUrl && data.largeUrl) {
                clearTimeout(timeout);
                unsubscribe();
                setUploadProgress('Complete!');
                resolve({
                  id: fileId,
                  urls: {
                    thumb: data.thumbUrl,
                    medium: data.mediumUrl,
                    large: data.largeUrl,
                    original: data.originalUrl || originalUrl
                  }
                });
              }
            }
          },
          (err) => {
            clearTimeout(timeout);
            unsubscribe();
            reject(err);
          }
        );
      });

      return result;
    } catch (err) {
      console.error('Image upload error:', err);
      setError(err.message);
      throw err;
    } finally {
      setIsUploading(false);
    }
  };

  /**
   * Subscribe to image processing status
   * 
   * @param {string} imageId - Image document ID
   * @param {Function} callback - Callback with { isProcessing, urls, metadata }
   * @returns {Function} - Unsubscribe function
   */
  const subscribeToImage = (imageId, callback) => {
    const db = getFirestore();
    const docRef = doc(db, 'images', imageId);

    const unsubscribe = onSnapshot(
      docRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          
          if (data.thumbUrl && data.mediumUrl && data.largeUrl) {
            callback({
              isProcessing: false,
              urls: {
                thumb: data.thumbUrl,
                medium: data.mediumUrl,
                large: data.largeUrl,
                original: data.originalUrl
              },
              metadata: {
                uploadedAt: data.uploadedAt,
                originalPath: data.originalFilePath
              }
            });
          } else {
            callback({ isProcessing: true });
          }
        } else {
          callback({ 
            isProcessing: false, 
            error: 'Image not found' 
          });
        }
      },
      (err) => {
        callback({ 
          isProcessing: false, 
          error: err.message 
        });
      }
    );

    return unsubscribe;
  };

  return {
    uploadImage,
    subscribeToImage,
    isUploading,
    uploadProgress,
    error
  };
};

/**
 * useImageUrls - Simple hook to get image URLs from Firestore
 * 
 * @param {string} imageId - Image document ID
 * @returns {Object} - { urls, isLoading, error }
 */
export const useImageUrls = (imageId) => {
  const [urls, setUrls] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!imageId) {
      setIsLoading(false);
      return;
    }

    const db = getFirestore();
    const docRef = doc(db, 'images', imageId);

    const unsubscribe = onSnapshot(
      docRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          
          if (data.thumbUrl && data.mediumUrl && data.largeUrl) {
            setUrls({
              thumb: data.thumbUrl,
              medium: data.mediumUrl,
              large: data.largeUrl,
              original: data.originalUrl
            });
            setIsLoading(false);
          } else if (data.originalUrl || data.originalImageUrl) {
            // Fallback to original while processing
            setUrls({
              original: data.originalUrl || data.originalImageUrl
            });
            setIsLoading(false);
          }
        } else {
          setError('Image not found');
          setIsLoading(false);
        }
      },
      (err) => {
        setError(err.message);
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [imageId]);

  return { urls, isLoading, error };
};