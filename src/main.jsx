import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Alegreya is imported here, not from index.css: there, its font files were never bundled
// and the app fell back to Georgia
import '@fontsource/alegreya/400.css'
import '@fontsource/alegreya/400-italic.css'
import '@fontsource/alegreya/500.css'
import '@fontsource/alegreya/700.css'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// The service worker (public/service-worker.js) keeps the app working on a weak festival signal.
// A new version is never forced on someone mid-use: once it has taken over, the page swaps to it
// quietly the next time it's out of sight.
if ('serviceWorker' in navigator) {
  if (import.meta.env.DEV) {
    // Locally nothing is cached, so changes always show
    navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister()));
    caches?.keys().then((names) => names.forEach((n) => caches.delete(n)));
  } else {
    let controlled = !!navigator.serviceWorker.controller;
    let swapping = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      // The first install takes control of the page it was installed from: nothing has changed
      if (!controlled) {
        controlled = true;
        return;
      }
      if (swapping) return;
      swapping = true;
      document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && window.location.reload());
    });
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/service-worker.js').catch((error) => console.error('Service worker:', error));
    });
  }
}

// A game chunk from a build that's since been replaced, and not saved offline: load the new build
// (once, and only when online: offline, a reload would find nothing better)
window.addEventListener('vite:preloadError', (event) => {
  if (!navigator.onLine || sessionStorage.getItem('remquest_reloaded_for_update')) return;
  sessionStorage.setItem('remquest_reloaded_for_update', '1');
  event.preventDefault();
  window.location.reload();
});
