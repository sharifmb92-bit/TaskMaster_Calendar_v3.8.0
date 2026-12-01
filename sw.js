/* TaskMaster Calendar Pro_v 3.8.0 | medbasha */
const CACHE_NAME = 'taskmaster-v3-7-6';
const APP_ASSETS = [
    './',
    './index.html',
    './app.js',
    './manifest.json',
    './icon-152.png',
    './icon-192.png'
];

// FIREBASE CLOUD MESSAGING EN SEGUNDO PLANO (PANTALLA APAGADA)
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');

firebase.initializeApp({
    apiKey: "AIzaSyAelzQOy8KFQ5OZkctKJS2DZUaxvaLMfRE",
    authDomain: "taskmastercalendar-a779e.firebaseapp.com",
    databaseURL: "https://taskmastercalendar-a779e-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "taskmastercalendar-a779e",
    storageBucket: "taskmastercalendar-a779e.firebasestorage.app",
    messagingSenderId: "628005433300",
    appId: "1:628005433300:web:b6a39ed06922a34de07041"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
    // Evita duplicar la alerta si el mensaje ya trae bloque 'notification' nativo
    if (payload.notification) return;

    const title = payload.data?.title || 'TaskMaster Alerta';
    const body = payload.data?.body || 'Tienes un recordatorio pendiente.';
    const tag = payload.data?.tag || 'taskmaster-push-' + Date.now();

    return self.registration.showNotification(title, {
        body: body,
        icon: './icon-192.png',
        badge: './icon-192.png',
        vibrate: [250, 120, 250, 120, 250],
        requireInteraction: true,
        renotify: true,
        tag: tag,
        data: { url: './index.html' }
    });
});

// INSTALACIÓN Y PRE-CACHÉ DE ARCHIVOS LOCALES
self.addEventListener('install', (event) => {
    self.skipWaiting();
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(APP_ASSETS).catch((err) => {
                console.warn('Aviso pre-caché SW:', err);
            });
        })
    );
});

// ACTIVACIÓN Y LIMPIEZA DE CACHÉS ANTIGUOS
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cache) => {
                    if (cache !== CACHE_NAME) {
                        return caches.delete(cache);
                    }
                })
            );
        }).then(() => self.clients.claim())
    );
});

// ESTRATEGIA NETWORK-FIRST CON RESPALDO OFFLINE PARA ARCHIVOS PROPIOS
self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;

    const requestUrl = new URL(event.request.url);
    if (requestUrl.origin !== self.location.origin) {
        return;
    }

    event.respondWith(
        fetch(event.request)
            .then((networkResponse) => {
                if (networkResponse && networkResponse.status === 200) {
                    const responseClone = networkResponse.clone();
                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(event.request, responseClone);
                    });
                }
                return networkResponse;
            })
            .catch(() => {
                return caches.match(event.request).then((cachedResponse) => {
                    return cachedResponse || caches.match('./index.html');
                });
            })
    );
});

// APERTURA AL PULSAR LA NOTIFICACIÓN
self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    const targetUrl = (event.notification.data && event.notification.data.url) ? event.notification.data.url : './index.html';

    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
            for (const client of clientList) {
                if ('focus' in client) {
                    return client.focus();
                }
            }
            if (clients.openWindow) {
                return clients.openWindow(targetUrl);
            }
        })
    );
});
