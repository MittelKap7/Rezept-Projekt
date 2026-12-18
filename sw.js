'use strict';
// Service Worker: macht die App offline nutzbar.
// Seiten und Skripte: immer zuerst die neueste Version aus dem Internet laden,
// nur ohne Verbindung die gespeicherte Kopie nehmen. Fotos: zuerst aus dem Speicher.
// Bei Änderungen an den Dateien die Versionsnummer erhöhen.
importScripts('data.js'); // liefert PHOTO_IDS
const CACHE = 'rezepte-v22';
const FILES = ['./', './index.html', './installieren.html', './style.css', './app.js', './zutaten.js', './data.js', './config.js', './cloud.js', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/icon-180.png']
  .concat(PHOTO_IDS.map(function (id) { return './img/' + id + '.jpg'; }));

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  var isPhoto = /\/img\/|\/icons\//.test(url.pathname);
  var fromNet = function () {
    return fetch(e.request, { cache: 'no-cache' }).then(function (res) {
      if (res && res.status === 200) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); }
      return res;
    });
  };
  if (isPhoto) {
    e.respondWith(caches.match(e.request).then(function (hit) { return hit || fromNet(); }));
  } else {
    e.respondWith(fromNet().catch(function () {
      return caches.match(e.request, { ignoreSearch: true }).then(function (hit) { return hit || caches.match('./index.html'); });
    }));
  }
});
