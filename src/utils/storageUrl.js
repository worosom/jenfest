// Older photos were saved as signed Cloud Storage links
// (storage.googleapis.com/<bucket>/<path>?GoogleAccessId=…&Signature=…), created by the
// image-resizing Cloud Function. Those signatures stop validating once the signing key
// rotates, and the image then fails with "SignatureDoesNotMatch".
//
// Storage rules allow anyone to read, so the same file can be served through Firebase's
// public link, which needs no signature and never expires. Anything else passes through.

export const publicStorageUrl = (url) => {
  if (!url || typeof url !== 'string') return url;
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }
  if (parsed.host !== 'storage.googleapis.com') return url;

  const [bucket, ...rest] = parsed.pathname.replace(/^\//, '').split('/');
  if (!bucket || !bucket.endsWith('.firebasestorage.app') && !bucket.endsWith('.appspot.com')) return url;

  const objectPath = decodeURIComponent(rest.join('/'));
  if (!objectPath) return url;
  return `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodeURIComponent(objectPath)}?alt=media`;
};
