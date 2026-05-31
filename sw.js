const CACHE_NAME = 'environmsafe-v1';
const urlsToCache = [
  '/index.html',
  '/manifest.json',
];

// Install Service Worker
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(urlsToCache).catch(() => {
        // If cache fails, just continue - offline-first will handle missing resources
        return Promise.resolve();
      });
    })
  );
  self.skipWaiting();
});

// Activate Service Worker
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Fetch Event - Network first, then cache, then offline
self.addEventListener('fetch', event => {
  // Skip non-GET requests
  if (event.request.method !== 'GET') {
    return;
  }

  event.respondWith(
    // Try network first
    fetch(event.request)
      .then(response => {
        // If response is successful, cache it
        if (response && response.status === 200) {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then(cache => {
            cache.put(event.request, responseClone);
          });
        }
        return response;
      })
      .catch(() => {
        // If network fails, try cache
        return caches.match(event.request).then(response => {
          // Return cached response or offline page
          return response || caches.match('/index.html');
        });
      })
  );
});

// Handle push notifications (optional)
self.addEventListener('push', event => {
  if (!event.data) return;
  
  const notificationData = event.data.json();
  const options = {
    body: notificationData.body || 'EnvironmSafe notification',
    icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192"><rect fill="%231A2744" width="192" height="192"/><text x="50%" y="50%" font-size="120" font-weight="900" fill="%23E8A317" text-anchor="middle" dominant-baseline="central" font-family="serif">ES</text></svg>',
    badge: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect fill="%23E8A317" width="96" height="96"/><text x="48" y="48" font-size="60" font-weight="900" fill="%231A2744" text-anchor="middle" dominant-baseline="central" font-family="serif">E</text></svg>',
    tag: 'environmsafe-notification',
    requireInteraction: false,
  };

  event.waitUntil(
    self.registration.showNotification('EnvironmSafe', options)
  );
});

// Handle notification clicks
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window' }).then(clientList => {
      // If app window exists, focus it
      for (let i = 0; i < clientList.length; i++) {
        const client = clientList[i];
        if (client.url === '/' && 'focus' in client) {
          return client.focus();
        }
      }
      // Otherwise, open a new window
      if (clients.openWindow) {
        return clients.openWindow('/');
      }
    })
  );
});
