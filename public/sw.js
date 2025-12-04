// Service Worker para notificações em background
const CACHE_NAME = 'safewalk-v1';
const urlsToCache = [
  '/',
  '/index.html',
  '/logo.png',
];

self.addEventListener('install', (event) => {
  console.log('Service Worker instalado');
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('Cache aberto');
      return cache.addAll(urlsToCache);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  console.log('Service Worker ativado');
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('Removendo cache antigo:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  event.waitUntil(clients.claim());
});

// Interceptar notificações push
self.addEventListener('push', (event) => {
  console.log('Notificação push recebida:', event);
  
  const data = event.data ? event.data.json() : {};
  const title = data.title || 'SafeWalk';
  const options = {
    body: data.body || 'Nova notificação',
    icon: data.icon || '/logo.png',
    badge: '/logo.png',
    vibrate: data.vibrate || [200, 100, 200],
    data: data.data || {},
    tag: data.tag || 'notification',
    requireInteraction: data.requireInteraction || false,
    actions: data.actions || [],
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

// Lidar com cliques em notificações
self.addEventListener('notificationclick', (event) => {
  console.log('Notificação clicada:', event.notification.tag);
  event.notification.close();

  // Lidar com ações de notificação
  if (event.action) {
    console.log('Ação da notificação:', event.action);
    // Aqui você pode adicionar lógica específica para diferentes ações
  }

  // Abrir ou focar na janela do app
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // Se já houver uma janela aberta, focar nela
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          return client.focus();
        }
      }
      // Caso contrário, abrir uma nova janela
      if (clients.openWindow) {
        return clients.openWindow('/');
      }
    })
  );
});

// Lidar com fechamento de notificações
self.addEventListener('notificationclose', (event) => {
  console.log('Notificação fechada:', event.notification.tag);
});

// Background sync para sincronizar dados quando conexão voltar
self.addEventListener('sync', (event) => {
  console.log('Background sync:', event.tag);
  if (event.tag === 'sync-walks') {
    event.waitUntil(syncWalks());
  }
});

async function syncWalks() {
  // Implementar lógica de sincronização de caminhadas pendentes
  console.log('Sincronizando caminhadas...');
}

// Interceptar requisições para cache
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((response) => {
      // Cache hit - retornar resposta
      if (response) {
        return response;
      }
      return fetch(event.request);
    })
  );
});
