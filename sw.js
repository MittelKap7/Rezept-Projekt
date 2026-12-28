'use strict';
// Service Worker: macht die App offline nutzbar.
// Seiten und Skripte: immer zuerst die neueste Version aus dem Internet laden,
// nur ohne Verbindung die gespeicherte Kopie nehmen.
// Fotos: werden beim ersten Ansehen gespeichert und danach direkt vom Gerät geladen
// (eigener Speicher, damit sie bei einem Update nicht neu geladen werden müssen).
// Bei Änderungen an den Dateien die Versionsnummer erhöhen.
const CACHE = 'rezepte-v46';
const PHOTOS = 'rezepte-fotos-v1';
const FILES = ['./', './index.html', './installieren.html', './style.css', './app.js', './zutaten.js', './data.js', './data-mehr.js', './data-mehr2.js', './data-mehr3.js', './data-mehr4.js', './data-mehr5.js', './data-mehr6.js', './data-mehr7.js', './data-mehr8.js', './data-mehr9.js', './data-mehr10.js', './data-mehr11.js', './data-braten.js', './data-winter.js', './config.js', './cloud.js', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/icon-180.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE && k !== PHOTOS; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  var isPhoto = /\/img\//.test(url.pathname);
  var isIcon = /\/icons\//.test(url.pathname);
  var fromNet = function (name) {
    return fetch(e.request, { cache: 'no-cache' }).then(function (res) {
      if (res && res.status === 200) { var copy = res.clone(); caches.open(name).then(function (c) { c.put(e.request, copy); }); }
      return res;
    });
  };
  if (isPhoto) {
    e.respondWith(caches.open(PHOTOS).then(function (c) { return c.match(e.request); }).then(function (hit) { return hit || fromNet(PHOTOS); }));
  } else if (isIcon) {
    e.respondWith(caches.match(e.request).then(function (hit) { return hit || fromNet(CACHE); }));
  } else {
    e.respondWith(fromNet(CACHE).catch(function () {
      return caches.match(e.request, { ignoreSearch: true }).then(function (hit) { return hit || caches.match('./index.html'); });
    }));
  }
});