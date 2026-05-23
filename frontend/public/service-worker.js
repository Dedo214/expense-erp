// ERP Expense Management - Service Worker
const CACHE = {
  STATIC: 'expense-erp-static-v2',
  DYNAMIC: 'expense-erp-dynamic-v2',
  API: 'expense-erp-api-v2',
  FONT: 'expense-erp-fonts-v1',
};

const STATIC_URLS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/logo192.png',
  '/logo512.png',
];

// Install
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE.STATIC).then((cache) => {
      return cache.addAll(STATIC_URLS).catch(() => {});
    })
  );
});

// Activate - clean old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter((k) => !Object.values(CACHE).includes(k))
          .map((k) => caches.delete(k))
      );
    })
  );
  self.clients.claim();
});

// Fetch strategy
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET
  if (request.method !== 'GET') return;

  // API calls - Network First with timeout
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(networkFirstWithTimeout(request, CACHE.API, 5000));
    return;
  }

  // Fonts - Cache First
  if (url.hostname.includes('fonts.googleapis') || url.hostname.includes('fonts.gstatic')) {
    event.respondWith(cacheFirst(request, CACHE.FONT));
    return;
  }

  // Static assets (build files with hashes) - Cache First
  if (url.pathname.startsWith('/assets/') || STATIC_URLS.includes(url.pathname)) {
    event.respondWith(cacheFirst(request, CACHE.STATIC));
    return;
  }

  // Navigation - Network First
  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, CACHE.DYNAMIC));
    return;
  }

  // Everything else - network first
  event.respondWith(networkFirst(request, CACHE.DYNAMIC));
});

// ── Cache Strategies ─────────────────────────────────

async function cacheFirst(request, cacheName) {
  const cached = await caches.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(cacheName);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    return new Response('Offline', { status: 503 });
  }
}

async function networkFirst(request, cacheName) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(cacheName);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await caches.match(request);
    if (cached) return cached;
    if (request.mode === 'navigate') {
      return caches.match('/index.html');
    }
    return new Response('Offline', { status: 503 });
  }
}

async function networkFirstWithTimeout(request, cacheName, timeout) {
  const timeoutPromise = new Promise((_, reject) =>
    setTimeout(() => reject(new Error('Timeout')), timeout)
  );

  try {
    const response = await Promise.race([fetch(request), timeoutPromise]);
    if (response.ok) {
      const cache = await caches.open(cacheName);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await caches.match(request);
    if (cached) return cached;
    return new Response(JSON.stringify({ data: null, error: 'offline' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

// ── Background Sync for Offline Operations ────────────
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-expenses') {
    event.waitUntil(syncOfflineExpenses());
  }
});

async function syncOfflineExpenses() {
  try {
    const db = await openOfflineDB();
    const tx = db.transaction('pendingExpenses', 'readonly');
    const store = tx.objectStore('pendingExpenses');
    const items = await store.getAll();

    for (const item of items) {
      try {
        await fetch('/api/expenses', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(item.data),
        });
        const deleteTx = db.transaction('pendingExpenses', 'readwrite');
        await deleteTx.objectStore('pendingExpenses').delete(item.id);
      } catch {}
    }
  } catch {}
}

function openOfflineDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('ExpenseERPSync', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('pendingExpenses', { keyPath: 'id', autoIncrement: true });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
