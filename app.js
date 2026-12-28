'use strict';
/* Rezepte-App für die Familie.
   Mit Supabase (config.js ausgefüllt): Anmeldung mit Name und Passwort. Rezepte, Geräte und Kategorien
   sind für alle gemeinsam. Favoriten, ausgewählte Geräte und der App-Name gehören jedem selbst.
   Ohne config.js: alles bleibt nur auf diesem Gerät. */

var $ = function (s) { return document.querySelector(s); };
var esc = function (s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
};
var PALETTE = ['#E8833A', '#B5472E', '#D9A441', '#6B8F4E', '#4F8A99', '#B8577A', '#8A6BB0', '#5E7B8C'];
var LOCAL_KEY = 'rezepte_lokal_v2', OLD_KEY = 'rezepte_state_v1', CACHE_KEY = 'rezepte_cache_v2', UI_KEY = 'rezepte_ansicht';

var S = null; // alle Daten: types, devices, cats, recipes, favs, me, people
var ui = { tab: 'gen', dev: {}, gens: [], progs: [], fav: false, q: '', view: null, viewAs: null, pick: [] };
var photos = {}, idb = null, photosReady = null, cook = null, wake = null, formPhoto = null, installEvt = null, loadedAt = 0;
try { var savedUi = JSON.parse(localStorage.getItem(UI_KEY)); if (savedUi) { ui.tab = savedUi.tab || 'gen'; ui.dev = savedUi.dev || {}; } } catch (e) { }
function saveUi() { try { localStorage.setItem(UI_KEY, JSON.stringify({ tab: ui.tab, dev: ui.dev })); } catch (e) { } }

/* ---------- Kleine Helfer ---------- */
function uid() { return 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function fmtTime(m) {
  m = Number(m) || 0; if (!m) return '';
  if (m < 60) return m + ' Min.';
  var h = Math.floor(m / 60), r = m % 60;
  return h + ' Std.' + (r ? ' ' + r + ' Min.' : '');
}
function fmtDate(s) {
  if (!s) return 'noch nie';
  var d = new Date(s);
  return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) + ' ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
}
function toast(msg) {
  var t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(function () { t.hidden = true; }, 3600);
}
// Fehler beim Speichern verständlich anzeigen.
function oops(e) {
  if (e) e.shown = true;
  toast(e && e.offline ? 'Keine Internetverbindung. Bitte später nochmal versuchen.' :
    e && e.denied ? 'Das darfst du nicht ändern. Nur wer es eingetragen hat (oder der Besitzer).' :
      'Das hat nicht geklappt: ' + (e && e.message || 'Fehler'));
  throw e;
}
function quiet() { }

/* ---------- Wer bin ich, was darf ich? ---------- */
function isOwner() { return S.me.role === 'owner'; }
function isEditor() { return S.me.role === 'owner' || S.me.role === 'editor'; }
function canEdit(x) { return !Cloud.on || isEditor() || (x && x.created_by === S.me.id); }
function viewer() { return ui.viewAs ? ui.viewAs.p : S.me; }
function favs() { return ui.viewAs ? ui.viewAs.favs : S.favs; }
function personName(id) { var p = (S.people || []).find(function (x) { return x.id === id; }); return p ? p.name : ''; }
function roleName(r) { return r === 'owner' ? 'Besitzer' : r === 'editor' ? 'darf alles bearbeiten' : 'Mitglied'; }

/* ---------- Geräte und Kategorien ---------- */
function sortBy(a, b) { return (a.sort || 0) - (b.sort || 0) || String(a.name).localeCompare(String(b.name)); }
function myDevices() {
  // Gewählt wird pro Geräte-Art: hat man ein Gerät einer Art, sieht man alle Geräte dieser Art
  // (auch solche, die später dazukommen).
  var ids = viewer().devices || [];
  var types = S.devices.filter(function (d) { return ids.indexOf(d.id) >= 0; }).map(function (d) { return d.type; });
  return S.devices.filter(function (d) { return types.indexOf(d.type) >= 0; }).sort(sortBy);
}
function typesShown() {
  var md = myDevices();
  return S.types.filter(function (t) { return md.some(function (d) { return d.type === t.id; }); }).sort(sortBy);
}
function curType() { return ui.tab === 'gen' ? null : S.types.find(function (t) { return t.id === ui.tab; }) || null; }
function devicesOfType(tid) { return myDevices().filter(function (d) { return d.type === tid; }); }
function curDev() {
  var t = curType(); if (!t) return null;
  var list = devicesOfType(t.id);
  return list.find(function (d) { return d.id === ui.dev[t.id]; }) || null; // nichts gewählt = „Allgemein“
}
function devById(id) { return S.devices.find(function (d) { return d.id === id; }) || null; }
function catsOf(devId) { return S.cats.filter(function (c) { return c.device === devId; }).sort(sortBy); }
function catOf(r) { return r.device ? S.cats.find(function (c) { return c.device === r.device && c.id === r.cat; }) || null : null; }
function genOf(r) { return S.cats.find(function (c) { return c.device === 'gen' && c.id === r.gen; }) || null; }
function setupOf(r) {
  if (r.setup && r.setup.length) return r.setup;
  var c = catOf(r);
  return c && c.setup ? c.setup.split('|') : [];
}
function byId(id) { return S.recipes.find(function (r) { return r.id === id; }); }
function photoOf(r) { return (!Cloud.on && photos[r.id]) || r.img || null; }

/* ---------- Speichern: gleiche Befehle für "nur dieses Gerät" und "gemeinsam online" ---------- */
var TBL = { device_types: 'types', devices: 'devices', categories: 'cats', recipes: 'recipes' };
function qs(m) { return Object.keys(m).map(function (k) { return k + '=eq.' + encodeURIComponent(m[k]); }).join('&'); }
function hit(row, m) { return Object.keys(m).every(function (k) { return row[k] === m[k]; }); }
function persist() { if (Cloud.on) saveCache(); else saveLocal(); }
function denied() { var e = new Error('nicht erlaubt'); e.denied = true; return e; }
var store = {
  insert: function (t, row) {
    var add = function (r) { if (t === 'recipes') S[TBL[t]].unshift(r); else S[TBL[t]].push(r); persist(); return r; };
    if (!Cloud.on) return Promise.resolve(add(Object.assign({ created_by: S.me.id, created_at: new Date().toISOString() }, row)));
    return Cloud.post(t, row).then(function (rows) { return add(rows[0]); }).catch(oops);
  },
  update: function (t, m, patch, optional) {
    var apply = function (res) {
      S[TBL[t]].forEach(function (r) { if (hit(r, m)) Object.assign(r, patch, (res || []).find(function (n) { return n.id === r.id && (!n.device || n.device === r.device); }) || {}); });
      persist();
    };
    if (!Cloud.on) { apply(); return Promise.resolve(); }
    return Cloud.patch(t + '?' + qs(m), patch).then(function (res) {
      if (!optional && (!res || !res.length)) throw denied();
      apply(res);
    }).catch(oops);
  },
  remove: function (t, m, optional) {
    var drop = function () { S[TBL[t]] = S[TBL[t]].filter(function (r) { return !hit(r, m); }); persist(); };
    if (!Cloud.on) { drop(); return Promise.resolve(); }
    return Cloud.del(t + '?' + qs(m)).then(function (res) {
      if (!optional && (!res || !res.length)) throw denied();
      drop();
    }).catch(oops);
  }
};
function saveMe(patch) {
  Object.assign(S.me, patch);
  if (!Cloud.on) { saveLocal(); return Promise.resolve(); }
  return Cloud.patch('profiles?id=eq.' + S.me.id, patch).then(function () { saveCache(); }).catch(oops);
}
function toggleFav(id) {
  if (ui.viewAs) { toast('In der Ansicht einer anderen Person kannst du keine Favoriten ändern.'); return; }
  var on = !S.favs[id];
  if (on) S.favs[id] = 1; else delete S.favs[id];
  showFav(id);
  if (!Cloud.on) { saveLocal(); return; }
  (on ? Cloud.post('favorites', { recipe_id: id }, 'return=minimal') :
    Cloud.del('favorites?user_id=eq.' + S.me.id + '&recipe_id=eq.' + encodeURIComponent(id)))
    .then(saveCache).catch(function (e) {
      if (on) delete S.favs[id]; else S.favs[id] = 1;
      showFav(id); try { oops(e); } catch (x) { }
    });
}
function showFav(id) {
  renderChips(); renderGrid();
  var b = $('#detailFav'), r = byId(id); if (b && r) b.outerHTML = favBtn(r);
}

/* ---------- Daten: Startinhalt, nur-lokal, Zwischenspeicher ---------- */
function startRow(r, i) {
  return { id: r.id, device: r.dev, cat: r.cat, gen: r.gen, title: r.title, fn: r.fn, time: r.time, temp: r.temp, serv: r.serv,
    setup: r.setup, ing: r.ing, steps: r.steps, img: r.img, start: true, pos: i };
}
function defaultData() {
  var cats = GEN_CATS.map(function (c, i) { return { device: 'gen', id: c.id, name: c.name, color: c.color, sort: i, setup: '' }; });
  DEVICES.forEach(function (d) {
    d.cats.forEach(function (c, i) { cats.push({ device: d.id, id: c.id, name: c.name, color: c.color, sort: i, setup: d.setup[c.id] || '' }); });
  });
  return {
    types: DEVICE_TYPES.map(function (t) { return { id: t.id, name: t.name, sort: t.sort }; }),
    devices: DEVICES.map(function (d) { return { id: d.id, type: d.type, name: d.name, sort: d.sort }; }),
    cats: cats,
    recipes: START_RECIPES.map(startRow)
  };
}
// Alte Daten (vor den Konten) auf diesem Gerät: eigene Rezepte und Favoriten.
function oldData() {
  var o = null; try { o = JSON.parse(localStorage.getItem(OLD_KEY)); } catch (e) { }
  if (!o || !o.recipes) return null;
  var startIds = {}; START_RECIPES.forEach(function (r) { startIds[r.id] = 1; });
  var ninjaCats = {}; START_CATS.forEach(function (c) { ninjaCats[c.id] = 1; });
  return {
    favs: o.recipes.filter(function (r) { return r.fav; }).map(function (r) { return r.id; }),
    own: o.recipes.filter(function (r) { return !r.start && !startIds[r.id]; }).map(function (r) {
      var n = r.dev === 'ninja';
      return { id: r.id, device: n ? 'ninja' : null, cat: n && ninjaCats[r.cat] ? r.cat : null, gen: null, title: r.title || 'Rezept',
        fn: r.fn || '', time: Number(r.time) || 0, temp: r.temp || '', serv: Number(r.serv) || 0, setup: null,
        ing: r.ing || [], steps: r.steps || [], img: null, start: false };
    })
  };
}
function loadLocal() {
  var s = null; try { s = JSON.parse(localStorage.getItem(LOCAL_KEY)); } catch (e) { }
  if (!s || !s.recipes) {
    s = defaultData();
    s.users = []; s.startVersion = NINJA_DATA_VERSION;
    var o = oldData();
    // Favoriten von früher bekommt der erste Benutzer auf diesem Gerät.
    if (o) { s.recipes = o.own.concat(s.recipes); s.oldFavs = o.favs; }
  }
  if (!s.users) { // Zwischenstand ohne Benutzer: einen daraus machen
    s.users = s.me ? [Object.assign({}, s.me, { favs: s.favs || {} })] : [];
    if (s.me) s.cur = s.me.id;
  }
  addMissingStart(s, false);
  linkUser(s, s.cur);
  return s;
}
// Benutzer auf diesem Gerät: jeder hat eigene Favoriten, Geräte und eigenen App-Namen.
function linkUser(s, id) {
  var u = s.users.find(function (x) { return x.id === id; }) || null;
  s.cur = u ? u.id : null; s.me = u; s.favs = u ? (u.favs = u.favs || {}) : {}; s.people = s.users;
}
// Nach einem Update neue Startrezepte, Geräte und Kategorien ergänzen.
function addMissingStart(s, all) {
  if (!all && (s.startVersion || 0) >= NINJA_DATA_VERSION) return 0;
  var D = defaultData(), n = 0;
  if ((s.startVersion || 0) < 9) { // neue Gruppe „Kaffeestückchen“: Reihenfolge der Gruppen neu setzen
    D.cats.forEach(function (c) {
      if (c.device !== 'gen') return;
      var x = s.cats.find(function (y) { return y.device === 'gen' && y.id === c.id; });
      if (x) x.sort = c.sort;
    });
  }
  if ((s.startVersion || 0) < 7) { // neuer Tab „Grillen“: bei allen Benutzern einblenden (abwählbar unter „+ Geräte“)
    (s.users || []).forEach(function (u) {
      u.devices = u.devices || [];
      ['gas', 'kohle', 'elektro'].forEach(function (id) { if (u.devices.indexOf(id) < 0) u.devices.push(id); });
    });
  }
  if ((s.startVersion || 0) < 6) { // „Combi“ überall mit C (Tab „Combi-Geräte“, „Combi-Pfanne“)
    var fix = function (v) { return typeof v === 'string' ? v.replace(/Kombi/g, 'Combi') : v; };
    s.types.forEach(function (t) { t.name = fix(t.name); });
    s.cats.forEach(function (c) { if (Array.isArray(c.setup)) c.setup = c.setup.map(fix); else c.setup = fix(c.setup); });
    s.recipes.forEach(function (r) {
      ['title', 'fn'].forEach(function (k) { r[k] = fix(r[k]); });
      ['ing', 'steps', 'setup'].forEach(function (k) { if (Array.isArray(r[k])) r[k] = r[k].map(fix); });
    });
  }
  if ((s.startVersion || 0) < 5) {
    // Neue Namen: „Ninja Combi“, Gruppen wie „Kuchen, Brot & Gebäck“, Programme ohne „Combi“
    D.devices.forEach(function (d) { var x = s.devices.find(function (y) { return y.id === d.id; }); if (x) x.name = d.name; });
    s.cats = s.cats.filter(function (c) { return !(c.device === 'ninja' && c.id === 'cb'); });
    D.cats.forEach(function (c) {
      if (c.device !== 'gen' && c.device !== 'ninja') return;
      var x = s.cats.find(function (y) { return y.device === c.device && y.id === c.id; });
      if (x) { x.name = c.name; x.sort = c.sort; }
    });
    var dm = {}; D.recipes.forEach(function (r) { dm[r.id] = r; });
    s.recipes.forEach(function (r) {
      var d = r.start && dm[r.id];
      if (d) { r.gen = d.gen; r.cat = d.cat; r.fn = d.fn; }
      else if (r.device === 'ninja') {
        if (r.cat === 'cb') { r.cat = 'backen'; r.fn = 'Backen mit Dampf'; }
        else { var c = s.cats.find(function (y) { return y.device === 'ninja' && y.id === r.cat; }); if (c) r.fn = c.name; }
      }
    });
  }
  var add = function (list, key) {
    D[key].forEach(function (x) {
      if (!list.some(function (y) { return y.id === x.id && (key !== 'cats' || y.device === x.device); })) { list.push(x); if (key === 'recipes') n++; }
    });
  };
  add(s.types, 'types'); add(s.devices, 'devices'); add(s.cats, 'cats'); add(s.recipes, 'recipes');
  s.startVersion = NINJA_DATA_VERSION;
  return n;
}
function saveLocal() {
  if (Cloud.on) { saveCache(); return; }
  try { localStorage.setItem(LOCAL_KEY, JSON.stringify(Object.assign({}, S, { me: undefined, favs: undefined, people: undefined }))); } catch (e) { toast('Speichern hat nicht geklappt. Bitte eine Sicherung herunterladen.'); }
}
function saveCache() {
  if (!Cloud.on || !S) return;
  try { localStorage.setItem(CACHE_KEY, JSON.stringify({ uid: S.me.id, S: S })); } catch (e) { }
}
function readCache() { try { return JSON.parse(localStorage.getItem(CACHE_KEY)); } catch (e) { return null; } }

/* ---------- Fotos auf dem Gerät (nur ohne Konten, und für die Übernahme alter Daten) ---------- */
function openDb() {
  return new Promise(function (res) {
    try {
      var r = indexedDB.open('rezepte-fotos', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('p'); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { res(null); };
    } catch (e) { res(null); }
  });
}
function dbAll() {
  return new Promise(function (res) {
    if (!idb) return res({});
    var out = {}, tx = idb.transaction('p');
    tx.objectStore('p').openCursor().onsuccess = function (e) {
      var c = e.target.result;
      if (c) { out[c.key] = c.value; c.continue(); }
    };
    tx.oncomplete = function () { res(out); };
    tx.onerror = function () { res(out); };
  });
}
function dbPut(k, v) { if (idb) idb.transaction('p', 'readwrite').objectStore('p').put(v, k); }
function dbDel(k) { if (idb) idb.transaction('p', 'readwrite').objectStore('p').delete(k); }
function dbClear() {
  return new Promise(function (res) {
    if (!idb) return res();
    var tx = idb.transaction('p', 'readwrite'); tx.objectStore('p').clear();
    tx.oncomplete = res; tx.onerror = res;
  });
}
function resizeImage(file, max) {
  return new Promise(function (res, rej) {
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () {
      var sc = Math.min(1, max / Math.max(img.width, img.height));
      var c = document.createElement('canvas');
      c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = function () { rej(new Error('Bild nicht lesbar')); };
    img.src = url;
  });
}
function uploadPhoto(id, dataUrl) {
  return fetch(dataUrl).then(function (r) { return r.blob(); }).then(function (b) { return Cloud.upload(id + '-' + Date.now().toString(36) + '.jpg', b); });
}

/* ---------- Online: laden, einrichten ---------- */
function loadCloud() {
  var u = Cloud.user();
  return Cloud.get('profiles?select=*&id=eq.' + u.id).then(function (rows) {
    var p = rows && rows[0];
    if (!p) { var e = new Error('Kein Konto gefunden'); e.status = 401; throw e; }
    if (!p.approved) return { waiting: p };
    return Promise.all([
      Cloud.get('device_types?select=*&order=sort,name'),
      Cloud.get('devices?select=*&order=sort,name'),
      Cloud.get('categories?select=*&order=sort'),
      Cloud.get('recipes?select=*&order=start.asc,pos.asc,created_at.desc'),
      Cloud.get('favorites?select=recipe_id&user_id=eq.' + u.id),
      Cloud.get('profiles?select=id,name,username,role,approved,devices,last_seen,created_at&order=created_at'),
      Cloud.get('meta?select=*')
    ]).then(function (a) {
      var f = {}; a[4].forEach(function (x) { f[x.recipe_id] = 1; });
      return { me: p, types: a[0], devices: a[1], cats: a[2], recipes: a[3], favs: f, people: a[5], meta: a[6] };
    });
  });
}
function metaVal(k) { var m = (S.meta || []).find(function (x) { return x.key === k; }); return m ? m.value : null; }
// Startinhalt in die gemeinsame Datenbank schreiben (nur Besitzer). Vorhandenes bleibt, wie es ist.
function seedCloud() {
  var D = defaultData();
  var ins = function (t, rows) { return Cloud.post(t, rows, 'resolution=ignore-duplicates,return=minimal'); };
  var p = ins('device_types', D.types).then(function () { return ins('devices', D.devices); }).then(function () { return ins('categories', D.cats); });
  for (var i = 0; i < D.recipes.length; i += 40) (function (part) { p = p.then(function () { return ins('recipes', part); }); })(D.recipes.slice(i, i + 40));
  return p.then(function () {
    return Cloud.post('meta', [{ key: 'start_version', value: String(NINJA_DATA_VERSION) }], 'resolution=merge-duplicates,return=minimal');
  });
}
function bootCloud() {
  if (!Cloud.user()) { showLogin('in'); return; }
  var c = readCache();
  if (!S && c && c.uid === Cloud.user().id && c.S) { S = c.S; render(); }
  loadCloud().then(afterLoad).catch(function (e) {
    if (e.offline) {
      if (S) toast('Keine Internetverbindung. Du siehst den letzten Stand.');
      else showMessage('Keine Internetverbindung', 'Beim ersten Start braucht die App Internet. Bitte WLAN oder mobile Daten einschalten.', 'recheck', 'Nochmal versuchen');
      return;
    }
    if (e.status === 401 || e.status === 403 || !Cloud.user()) { Cloud.signOut(); S = null; showLogin('in'); return; }
    showMessage('Da stimmt etwas nicht', 'Die Datenbank antwortet nicht richtig (' + esc(e.message) + '). Bitte dem Besitzer der App Bescheid sagen.', 'recheck', 'Nochmal versuchen');
  });
}
function afterLoad(d) {
  if (d.waiting) { S = null; showWaiting(d.waiting); return; }
  var first = !S;
  S = { me: d.me, types: d.types, devices: d.devices, cats: d.cats, recipes: d.recipes, favs: d.favs, people: d.people, meta: d.meta };
  loadedAt = Date.now(); saveCache();
  if (isOwner() && (!S.types.length || Number(metaVal('start_version') || 0) < NINJA_DATA_VERSION)) {
    showMessage('Einen Moment …', 'Die Rezepte werden für alle eingerichtet.', null);
    return seedCloud().then(function () { closeOverlay(); return loadCloud(); }).then(afterLoad).catch(function (e) {
      showMessage('Einrichten hat nicht geklappt', esc(e.message) + '. Ist die Datei supabase/schema.sql in Supabase ausgeführt?', 'recheck', 'Nochmal versuchen');
    });
  }
  if (ui.view && (ui.view.type === 'login' || ui.view.type === 'msg')) closeOverlay();
  render();
  if (first || !S.me.last_seen || Date.now() - new Date(S.me.last_seen) > 3600000) {
    S.me.last_seen = new Date().toISOString();
    Cloud.patch('profiles?id=eq.' + S.me.id, { last_seen: S.me.last_seen }).catch(quiet);
  }
  photosReady.then(takeOverOld);
  if (!S.me.setup_done && !ui.view) openPicker(true);
}
// Einmal pro Gerät: Favoriten und eigene Rezepte von früher in das Konto übernehmen.
function takeOverOld() {
  var flag = 'rezepte_uebernommen_' + S.me.id;
  try { if (localStorage.getItem(flag)) return; localStorage.setItem(flag, '1'); } catch (e) { return; }
  var o = oldData(); if (!o) return;
  var f = o.favs.filter(function (id) { return byId(id) && !S.favs[id]; });
  if (f.length) {
    Cloud.post('favorites', f.map(function (id) { return { recipe_id: id }; }), 'resolution=ignore-duplicates,return=minimal')
      .then(function () { f.forEach(function (id) { S.favs[id] = 1; }); saveCache(); renderChips(); renderGrid(); }).catch(quiet);
  }
  var own = o.own.filter(function (r) { return !byId(r.id); });
  if (!own.length) return;
  if (!confirm('Auf diesem Gerät gibt es ' + own.length + ' selbst eingetragene Rezepte von früher. Sollen sie jetzt für alle hochgeladen werden?')) return;
  var p = Promise.resolve();
  own.forEach(function (r) {
    p = p.then(function () {
      return (photos[r.id] ? uploadPhoto(r.id, photos[r.id]) : Promise.resolve(null)).then(function (img) {
        r.img = img; return Cloud.post('recipes', r);
      }).then(function (rows) { S.recipes.unshift(rows[0]); });
    });
  });
  p.then(function () { saveCache(); render(); toast(own.length + ' Rezepte hochgeladen ✓'); })
    .catch(function () { toast('Nicht alle alten Rezepte konnten hochgeladen werden.'); });
}

/* ---------- Anmeldung ---------- */
function logoHtml() { return '<div class="logo"><img src="icons/icon-192.png" alt="" width="88" height="88"></div>'; }
function showLogin(mode) {
  ui.view = { type: 'login', mode: mode };
  var up = mode === 'up';
  showOverlay('<div class="login" id="login">' + logoHtml() + '<h1>Unsere Rezepte</h1>' +
    '<p>' + (up ? 'Erstelle dein eigenes Konto. Du brauchst keine E-Mail.' : 'Melde dich mit deinem Namen und Passwort an.') + '</p>' +
    '<form id="lf" class="form" data-mode="' + mode + '">' +
    '<label>Dein Name<input name="who" required maxlength="40" autocomplete="username" autocapitalize="words" placeholder="Benutzername"></label>' +
    '<label>Passwort' + (up ? '<small>Mindestens 6 Zeichen. Bitte gut merken oder aufschreiben.</small>' : '') +
    '<input name="pw" id="pw" type="password" required minlength="6" autocomplete="' + (up ? 'new-password' : 'current-password') + '"></label>' +
    '<label class="check"><input type="checkbox" id="showPw"> Passwort anzeigen</label>' +
    '<p class="err" id="lerr" hidden></p>' +
    '<button class="btn primary big" type="submit">' + (up ? 'Konto erstellen' : 'Anmelden') + '</button></form>' +
    (up ? '<button class="btn ghost" data-a="loginMode" data-id="in">← Ich habe schon ein Konto</button>' :
      '<p class="alt">Neu hier?</p><button class="btn big" data-a="loginMode" data-id="up">Konto erstellen</button>' +
      '<p class="small">Passwort vergessen? Sag dem Besitzer der App Bescheid. Er kann dir ein neues geben.</p>') +
    '</div>', 'full');
}
function authMsg(e) {
  var m = String(e && e.message || '').toLowerCase();
  if (e && e.offline) return 'Keine Internetverbindung.';
  if (e && e.code === 'confirm') return 'Das Konto ist erstellt, aber in Supabase ist noch „Confirm email“ eingeschaltet. Bitte dem Besitzer sagen.';
  if (m.indexOf('invalid login') >= 0 || m.indexOf('invalid_credentials') >= 0) return 'Name oder Passwort stimmt nicht.';
  if (m.indexOf('already') >= 0) return 'Diesen Namen gibt es schon. Bitte anmelden oder einen anderen Namen nehmen.';
  if (m.indexOf('password') >= 0) return 'Das Passwort ist zu kurz. Bitte mindestens 6 Zeichen.';
  if (e && e.status === 429) return 'Zu viele Versuche. Bitte eine Minute warten.';
  return 'Das hat nicht geklappt: ' + (e && e.message || 'Fehler');
}
function doLogin(form) {
  var fd = new FormData(form), name = String(fd.get('who') || '').trim(), pw = String(fd.get('pw') || ''), up = form.dataset.mode === 'up';
  var err = function (t) { var el = $('#lerr'); el.textContent = t; el.hidden = false; };
  if (Cloud.slug(name).length < 2) return err('Bitte einen Namen mit mindestens 2 Buchstaben eingeben.');
  if (pw.length < 6) return err('Das Passwort braucht mindestens 6 Zeichen.');
  var btn = form.querySelector('[type=submit]'); btn.disabled = true;
  (up ? Cloud.signUp(name, pw) : Cloud.signIn(name, pw)).then(function () {
    S = null; ui.viewAs = null; closeOverlay(); bootCloud();
  }).catch(function (e) { btn.disabled = false; err(authMsg(e)); });
}
function showWaiting(p) {
  ui.view = { type: 'msg' };
  showOverlay('<div class="login">' + logoHtml() + '<h1>Fast geschafft, ' + esc(p.name) + '!</h1>' +
    '<p>Dein Konto ist erstellt. Der Besitzer der App muss dich noch freischalten. So kommen keine Fremden hinein.</p>' +
    '<p>Sag ihm kurz Bescheid. Danach hier tippen:</p>' +
    '<button class="btn primary big" data-a="recheck">Nochmal prüfen</button>' +
    '<button class="btn ghost" data-a="logout">Abmelden</button></div>', 'full');
}
// Ohne Server: Wer benutzt die App gerade? (Benutzer gelten nur auf diesem Gerät)
function showWho() {
  ui.view = { type: 'login' };
  var users = S.users || [];
  showOverlay('<div class="login">' + logoHtml() + '<h1>' + (users.length ? 'Wer bist du?' : 'Willkommen!') + '</h1>' +
    '<p>' + (users.length ? 'Tippe auf deinen Namen.' : 'Erstelle deinen Benutzer. Dann hast du deine eigenen Favoriten und Geräte.') + '</p>' +
    (users.length ? '<div class="userlist">' + users.map(function (u) {
      return '<button class="btn big" data-a="useUser" data-id="' + esc(u.id) + '">' + esc(u.name) + '</button>';
    }).join('') + '</div><p class="alt">Jemand anderes?</p>' : '') +
    '<form id="nuf" class="form"><label>Dein Name<input name="who" required maxlength="40" autocapitalize="words" placeholder="Benutzername"></label>' +
    '<p class="err" id="lerr" hidden></p>' +
    '<button class="btn ' + (users.length ? '' : 'primary ') + 'big" type="submit">Neuen Benutzer erstellen</button></form>' +
    '<p class="small">Die Benutzer gelten nur auf diesem Gerät.</p></div>', 'full');
}
function newLocalUser(form) {
  var name = String(new FormData(form).get('who') || '').trim();
  var err = function (t) { var el = $('#lerr'); el.textContent = t; el.hidden = false; };
  if (name.length < 2) return err('Bitte einen Namen mit mindestens 2 Buchstaben eingeben.');
  if (S.users.some(function (u) { return u.name.toLowerCase() === name.toLowerCase(); })) return err('Diesen Namen gibt es hier schon. Tippe oben darauf.');
  var u = { id: uid(), name: name, role: 'owner', approved: true, devices: [], app_name: 'Rezepte', setup_done: false, favs: {}, created_at: new Date().toISOString() };
  if (!S.users.length && S.oldFavs) { S.oldFavs.forEach(function (id) { u.favs[id] = 1; }); delete S.oldFavs; }
  S.users.push(u);
  switchTo(u.id);
}
function switchTo(id) {
  linkUser(S, id); saveLocal();
  ui.tab = 'gen'; clearFilter(); ui.q = ''; $('#q').value = ''; saveUi();
  closeOverlay(); render(); window.scrollTo(0, 0);
  if (!S.me.setup_done) openPicker(true); else toast('Hallo ' + S.me.name + '!');
}

function showMessage(title, text, action, label) {
  ui.view = { type: 'msg' };
  showOverlay('<div class="login">' + logoHtml() + '<h1>' + esc(title) + '</h1><p>' + text + '</p>' +
    (action ? '<button class="btn primary big" data-a="' + action + '">' + esc(label) + '</button>' : '') +
    (Cloud.user() ? '<button class="btn ghost" data-a="logout">Abmelden</button>' : '') + '</div>', 'full');
}

/* ---------- Anzeige: Hauptseite ---------- */
var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-9.2-8.6C1.3 8.4 3 5 6.4 5c2 0 3.3 1.1 4.1 2.3h3c.8-1.2 2.1-2.3 4.1-2.3C21 5 22.7 8.4 21.2 11.4 19 15.6 12 20 12 20z" stroke-linejoin="round"/></svg>';
function placeholder(color, text, cls) {
  return '<div class="ph' + (cls ? ' ' + cls : '') + '" style="--c:' + esc(color) + '"><span>' + esc(text) + '</span></div>';
}
function visual(r, big) {
  var p = photoOf(r), c = catOf(r) || genOf(r);
  if (p) return '<img src="' + esc(p) + '" alt="' + esc(r.title) + '"' + (big ? '' : ' loading="lazy"') + '>';
  return placeholder(c && c.color || '#C8553D', (r.title || '?').trim().charAt(0).toUpperCase());
}
function render() {
  if (!S || !S.me) return;
  var name = viewer().app_name || 'Rezepte';
  $('#appName').textContent = name; document.title = name;
  var bar = $('#viewAsBar');
  if (ui.viewAs) {
    bar.innerHTML = '<span>Du siehst die App so wie <b>' + esc(ui.viewAs.p.name) + '</b>.</span><button class="btn" data-a="endViewAs">Zurück zu mir</button>';
    bar.hidden = false;
  } else bar.hidden = true;
  renderTabs(); renderChips(); renderGrid();
}
// Kurzname einer Geräte-Art für den Knopf „Alle …“ (z. B. „Alle Combi“)
function typeShort(t) {
  var d = DEVICE_TYPES.find(function (x) { return x.id === t.id; });
  return (d && d.short) || t.short || String(t.name).split(/[-\s]/)[0];
}
function renderTabs() {
  var ts = typesShown();
  if (ui.tab !== 'gen' && !ts.some(function (t) { return t.id === ui.tab; })) ui.tab = 'gen';
  var tab = function (id, name) { return '<button class="tab' + (ui.tab === id ? ' on' : '') + '" data-a="tab" data-id="' + esc(id) + '">' + esc(name) + '</button>'; };
  $('#tabs').innerHTML = tab('gen', 'Allgemein') + ts.map(function (t) { return tab(t.id, t.name); }).join('') +
    '<button class="tab add" data-a="pick">+ Geräte</button>';
  var t = curType(), m = $('#models');
  if (!t) { m.hidden = true; m.innerHTML = ''; return; }
  var cd = curDev();
  // Unter jeder Geräte-Art: „Allgemein“ (alle Rezepte dieser Art) und die einzelnen Geräte.
  // „Alle Combi“, „Alle Slush“ …
  m.innerHTML = '<button class="model' + (cd ? '' : ' on') + '" data-a="model" data-id="all">Alle ' + esc(typeShort(t)) + '</button>' +
    devicesOfType(t.id).map(function (d) {
      return '<button class="model' + (cd && d.id === cd.id ? ' on' : '') + '" data-a="model" data-id="' + esc(d.id) + '">' + esc(d.name) + '</button>';
    }).join('');
  m.hidden = false;
}
// Welche Rezepte gehören zur jetzigen Ansicht (vor den Filtern)?
function scope() {
  var d = curDev(), t = curType();
  if (d) return S.recipes.filter(function (r) { return r.device === d.id; });
  if (t) return S.recipes.filter(function (r) { var x = devById(r.device); return x && x.type === t.id; });
  return S.recipes;
}
// Programm eines Rezepts. Beim einzelnen Gerät die Kennung, bei „Alle Combi“ usw. der Name,
// damit gleich heißende Programme verschiedener Marken (z. B. „Grillen“) ein Knopf sind.
function progOf(r) {
  if (curDev()) return r.cat;
  var c = catsOf(r.device).find(function (x) { return x.id === r.cat; });
  return c ? c.name : '';
}
// Programm-Knöpfe der jetzigen Ansicht: [{id, name}]
function progList() {
  var d = curDev(), t = curType();
  if (d) return catsOf(d.id).map(function (c) { return { id: c.id, name: c.name }; });
  if (!t) return []; // im großen Tab „Allgemein“ keine Programme (jede Geräte-Art hat andere)
  var seen = {}, out = [];
  devicesOfType(t.id).forEach(function (dv) {
    catsOf(dv.id).forEach(function (c) { if (!seen[c.name]) { seen[c.name] = 1; out.push({ id: c.name, name: c.name }); } });
  });
  return out;
}
function clearFilter() { ui.gens = []; ui.progs = []; ui.fav = false; }
function isIn(list, v) { return list.indexOf(v) >= 0; }
// Filter: innerhalb einer Reihe „oder“ (Fleisch oder Nudeln), zwischen den Reihen „und“.
function passes(r, skip) {
  if (skip !== 'fav' && ui.fav && !favs()[r.id]) return false;
  if (skip !== 'gen' && ui.gens.length && !isIn(ui.gens, r.gen)) return false;
  if (skip !== 'prog' && ui.progs.length && !isIn(ui.progs, progOf(r))) return false;
  return true;
}
function renderChips() {
  var d = curDev(), list = scope(), F = favs();
  var gens = catsOf('gen'), progs = progList();
  ui.gens = ui.gens.filter(function (id) { return gens.some(function (c) { return c.id === id; }); });
  ui.progs = ui.progs.filter(function (id) { return progs.some(function (c) { return c.id === id; }); });
  var chip = function (a, id, name, n, on) {
    return '<button class="chip' + (on ? ' on' : '') + '" data-a="' + a + '" data-id="' + esc(id) + '" aria-pressed="' + !!on + '">' + esc(name) + ' <span class="count">' + n + '</span></button>';
  };
  var forGen = list.filter(function (r) { return passes(r, 'gen'); });
  // Am Handy werden die Knöpfe auf 4 Reihen verteilt (ähnlich lang), am PC laufen sie normal um.
  var pack = function (label, items) {
    var rows = [[], [], [], []], w = [0, 0, 0, 0];
    items.forEach(function (it) {
      var k = w.indexOf(Math.min.apply(null, w));
      rows[k].push(it.html); w[k] += it.name.length + 5;
    });
    var phone = items.filter(function (it) { return !it.deskOnly; }).length === items.length ? rows : (function () {
      var rr = [[], [], [], []], ww = [0, 0, 0, 0];
      items.filter(function (it) { return !it.deskOnly; }).forEach(function (it) { var k = ww.indexOf(Math.min.apply(null, ww)); rr[k].push(it.html); ww[k] += it.name.length + 5; });
      return rr;
    })();
    return '<div class="crow flat"><span class="clabel">' + label + '</span>' + items.map(function (it) { return it.html; }).join('') + '</div>' +
      '<div class="crow packed"><span class="clabel">' + label + '</span><div class="rows">' +
      phone.filter(function (r) { return r.length; }).map(function (r) { return '<div class="r">' + r.join('') + '</div>'; }).join('') + '</div></div>';
  };
  var gi = [
    { name: 'Alle', html: chip('allf', '', 'Alle', list.length, !ui.gens.length && !ui.progs.length && !ui.fav) }
  ];
  gens.forEach(function (c) {
    var n = forGen.filter(function (r) { return r.gen === c.id; }).length;
    // Nur Gruppen zeigen, für die es hier Rezepte gibt (beim Slush-Eis z. B. nur Getränke).
    if (!n && !isIn(ui.gens, c.id) && !list.some(function (r) { return r.gen === c.id; })) return;
    gi.push({ name: c.name, html: chip('gen', c.id, c.name, n, isIn(ui.gens, c.id)) });
  });
  var h = pack('Was kochst du?', gi);
  if (progs.length) {
    var forProg = list.filter(function (r) { return passes(r, 'prog'); });
    h += pack('Programm', progs.map(function (c) {
      return { name: c.name, html: chip('prog', c.id, c.name, forProg.filter(function (r) { return progOf(r) === c.id; }).length, isIn(ui.progs, c.id)) };
    }));
  }
  $('#chips').innerHTML = h;
  var fb = $('#favToggle'); if (fb) { fb.classList.toggle('on', !!ui.fav); fb.setAttribute('aria-pressed', String(!!ui.fav)); }
}
/* ---------- Suche: verzeiht Umlaute und kleine Tippfehler ----------
   „Knodel“ findet „Knödel“, „Chorros“ findet „Churros“. Wenn nichts genau passt,
   sucht die App ähnliche Wörter und fragt „Meintest du …?“. */
var searchInfo = { fuzzy: false, sugg: '' };
var hayCache = new WeakMap();
function normText(s) {
  return String(s || '').toLowerCase()
    .replace(/ß/g, 'ss').replace(/ä|ae/g, 'a').replace(/ö|oe/g, 'o').replace(/ü|ue/g, 'u')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ').trim();
}
function recipeHay(r) {
  var dv = devById(r.device);
  var tags = (window.SEARCH_TAGS && window.SEARCH_TAGS[r.id]) || '';
  var src = [r.title, r.fn, dv ? dv.name : '', tags].concat(r.ing || []).join(' ');
  var c = hayCache.get(r);
  if (!c || c.src !== src) {
    var text = normText(src), seen = {};
    c = { src: src, text: text, title: normText(r.title), words: text.split(' ').filter(function (w) { if (w.length < 3 || seen[w]) return false; return (seen[w] = true); }) };
    hayCache.set(r, c);
  }
  return c;
}
function allowedTypos(w) { return w.length <= 3 ? 0 : w.length <= 5 ? 1 : 2; }
// Wie viele Buchstaben muss man ändern, damit q irgendwo in t vorkommt? (q darf Teil von t sein)
function partDist(q, t) {
  var m = q.length, n = t.length, prev = new Array(n + 1), cur = new Array(n + 1), i, j;
  for (j = 0; j <= n; j++) prev[j] = 0;
  for (i = 1; i <= m; i++) {
    cur[0] = i;
    for (j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (q[i - 1] === t[j - 1] ? 0 : 1));
    var tmp = prev; prev = cur; cur = tmp;
  }
  return Math.min.apply(null, prev);
}
// Abstand zwischen zwei ganzen Wörtern (für den Vorschlag).
function wordDist(a, b) {
  var m = a.length, n = b.length, prev = [], cur = [], i, j;
  for (j = 0; j <= n; j++) prev[j] = j;
  for (i = 1; i <= m; i++) {
    cur = [i];
    for (j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}
// Bester Abstand eines Suchworts in einem Rezept (99 = passt nicht).
function fuzzyScore(qw, words) {
  var max = allowedTypos(qw), best = 99;
  if (!max) return best;
  for (var i = 0; i < words.length && best > 0; i++) {
    var w = words[i];
    if (w.length < qw.length - max) continue;
    var d = partDist(qw, w);
    if (d < best) best = d;
  }
  return best <= max ? best : 99;
}
// Vorschlag „Meintest du …?“ aus den Wörtern der Rezeptnamen.
function suggestQuery(qwords, list) {
  var vocab = {};
  list.forEach(function (r) {
    String(r.title || '').split(/[^A-Za-zÄÖÜäöüßéèê]+/).forEach(function (w) {
      if (w.length >= 3) { var k = normText(w); if (!vocab[k]) vocab[k] = w; }
    });
  });
  var keys = Object.keys(vocab), changed = false;
  var cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
  // Die Wörter so, wie sie eingetippt wurden (für Wörter, die richtig sind).
  var orig = String(ui.q).trim().split(/[^A-Za-zÄÖÜäöüßÀ-ÿ0-9]+/).filter(Boolean);
  if (orig.length !== qwords.length) orig = [];
  var out = qwords.map(function (qw, i) {
    var max = allowedTypos(qw);
    if (!max || keys.some(function (k) { return k.indexOf(qw) >= 0; }) ||
        list.some(function (r) { return recipeHay(r).text.indexOf(qw) >= 0; })) return vocab[qw] || orig[i] || qw;
    // a) Ein ganzes Wort aus den Rezeptnamen, das fast gleich ist („Lasange“ → „Lasagne“).
    var best = null, bestD = 99;
    keys.forEach(function (k) {
      if (Math.abs(k.length - qw.length) > max) return;
      var d = wordDist(qw, k);
      if (d < bestD || (d === bestD && best && k.length < best.length)) { bestD = d; best = k; }
    });
    if (best && bestD <= max) { changed = true; return vocab[best]; }
    // b) Ein Teil eines längeren Worts („Gulash“ → „Gulasch“ aus „Rindergulasch“).
    //    Teile, die bis zum Wortende gehen, gewinnen („Knodl“ → „Knödel“, nicht „Knobl“ aus Knoblauch).
    var part = null, bestS = 99, partD = 99;
    keys.forEach(function (k) {
      if (k.length <= qw.length) return;
      var orig = vocab[k].toLowerCase(), same = orig.length === k.length;
      for (var L = qw.length - 1; L <= qw.length + 1; L++) {
        for (var s = 0; s + L <= k.length; s++) {
          var d = wordDist(qw, k.substr(s, L));
          if (d > max) continue;
          var score = d * 10 - (s + L === k.length ? 4 : 0) - (L >= qw.length ? 1 : 0);
          if (score < bestS) { bestS = score; partD = d; part = same ? orig.substr(s, L) : k.substr(s, L); }
        }
      }
    });
    if (part && partD <= max) { changed = true; return cap(part); }
    return orig[i] || qw;
  });
  return changed ? out.join(' ') : '';
}
// Genau suchen (Umlaute egal): Jedes Suchwort muss vorkommen. Rezepte mit den Wörtern im Namen zuerst.
function exactSearch(base, qwords) {
  var list = base.filter(function (r) {
    var h = recipeHay(r).text;
    return qwords.every(function (w) { return h.indexOf(w) >= 0; });
  });
  var rank = function (r) { var t = recipeHay(r).title; return qwords.filter(function (w) { return t.indexOf(w) >= 0; }).length; };
  return list.sort(function (a, b) { return rank(b) - rank(a); });
}
function filtered() {
  var qn = normText(ui.q), qwords = qn ? qn.split(' ') : [];
  searchInfo = { fuzzy: false, sugg: '', used: false };
  var base = scope().filter(function (r) { return passes(r); });
  if (!qwords.length) return base;
  // 1. Genau suchen.
  var list = exactSearch(base, qwords);
  if (list.length) return list;
  // 2. Nichts gefunden: Gibt es ein ähnliches Wort in den Rezeptnamen? Dann gleich danach suchen.
  var sugg = suggestQuery(qwords, base);
  if (sugg) {
    var better = exactSearch(base, normText(sugg).split(' '));
    if (better.length) { searchInfo = { fuzzy: true, sugg: sugg, used: true }; return better; }
    sugg = ''; // Der Vorschlag findet auch nichts: nicht anzeigen.
  }
  // 3. Sonst: ähnliche Wörter erlauben (kleine Tippfehler).
  var scored = [];
  base.forEach(function (r) {
    var c = recipeHay(r), sum = 0;
    for (var i = 0; i < qwords.length; i++) {
      var d = c.text.indexOf(qwords[i]) >= 0 ? 0 : fuzzyScore(qwords[i], c.words);
      if (d === 99) return;
      sum += d;
    }
    var inTitle = qwords.every(function (w) { return fuzzyScore(w, c.title.split(' ')) < 99 || c.title.indexOf(w) >= 0; });
    scored.push({ r: r, s: sum - (inTitle ? 0.5 : 0) });
  });
  scored.sort(function (a, b) { return a.s - b.s; });
  searchInfo = { fuzzy: true, sugg: sugg, used: false };
  return scored.map(function (x) { return x.r; });
}
function hitsLine(n) {
  var q = ui.q.trim();
  if (!q) return '';
  var clear = '<button class="btn ghost" data-a="clearq">✕ Suche löschen</button>';
  if (searchInfo.used) {
    return '<div class="hits" id="hits"><span>' + (n === 1 ? '1 Treffer' : n + ' Treffer') + ' für „' + esc(searchInfo.sugg) + '“' +
      '<small>Du hast „' + esc(q) + '“ geschrieben. Ich zeige dir „' + esc(searchInfo.sugg) + '“.</small></span>' + clear + '</div>';
  }
  if (searchInfo.fuzzy) {
    var s = searchInfo.sugg;
    var txt = s ? 'Meintest du <button class="sugg" data-a="sugg" data-id="' + esc(s) + '">' + esc(s) + '</button>?' :
      'Keine genauen Treffer für „' + esc(q) + '“.';
    return '<div class="hits" id="hits"><span>' + txt + (n ? ' <small>' + n + ' ähnliche Treffer</small>' : '') + '</span>' + clear + '</div>';
  }
  return '<div class="hits" id="hits"><span>' + (n === 1 ? '1 Treffer' : n + ' Treffer') + ' für „' + esc(q) + '“</span>' + clear + '</div>';
}
function renderGrid() {
  var list = filtered(), F = favs(), d = curDev(), t = curType();
  if (!list.length) {
    $('#grid').innerHTML = hitsLine(0) + '<div class="empty">' + (ui.q ? 'Nichts gefunden. Versuch es mit einem anderen Wort.' :
      ui.fav ? 'Hier noch keine Favoriten. Tippe bei einem Rezept auf das Herz.' :
        ui.gens.length || ui.progs.length ? 'Dazu gibt es hier noch nichts. Tippe oben auf „Alle“.' :
          'Hier ist noch nichts. Tippe unten auf „Neues Rezept“.') + '</div>';
    return;
  }
  $('#grid').innerHTML = hitsLine(list.length) + list.map(function (r) {
    var meta = [], dv = devById(r.device);
    if (r.time) meta.push(fmtTime(r.time));
    if (r.temp) meta.push(esc(r.temp));
    if (d || t) { if (dv) meta.push(esc(dv.name)); if (r.fn) meta.push(esc(r.fn)); } // im Gerät: Gerät und Programm
    else if (dv) meta.push(esc(dv.name));          // in „Allgemein“: das Gerät
    var on = !!F[r.id];
    return '<article class="card" data-a="open" data-id="' + esc(r.id) + '" tabindex="0" role="button">' +
      '<div class="pic">' + visual(r) + '</div>' +
      '<button class="heart' + (on ? ' on' : '') + '" data-a="fav" data-id="' + esc(r.id) + '" aria-label="Favorit" aria-pressed="' + on + '">' + HEART + '</button>' +
      '<div class="body"><h3>' + esc(r.title) + '</h3><div class="meta">' + meta.map(function (m) { return '<span>' + m + '</span>'; }).join('') + '</div></div></article>';
  }).join('');
}

/* ---------- Overlays ---------- */
function showOverlay(html, cls) {
  var o = $('#overlay');
  o.className = 'overlay' + (cls ? ' ' + cls : '');
  o.innerHTML = html; o.hidden = false; o.scrollTop = 0;
  document.body.classList.add('noscroll');
}
function closeOverlay() {
  $('#overlay').hidden = true; $('#overlay').innerHTML = '';
  document.body.classList.remove('noscroll');
  ui.view = null; stopCook();
}
function sheet(back, inner, backLabel, right) {
  return '<div class="sheet"><div class="bar">' + (back ? '<button class="btn ghost" data-a="' + back + '">' + (backLabel || '← Zurück') + '</button>' : '<span></span>') + (right || '') + '</div>' + inner + '</div>';
}

/* ---------- Rezept ansehen ---------- */
function openDetail(id) {
  var r = byId(id); if (!r) return;
  ui.view = { type: 'detail', id: id };
  var dv = devById(r.device), c = catOf(r), g = genOf(r), setup = setupOf(r), who = !r.start ? personName(r.created_by) : '';
  var facts = '';
  if (r.time) facts += '<div class="fact"><small>Zeit</small>' + fmtTime(r.time) + '</div>';
  if (r.temp) facts += '<div class="fact"><small>Temperatur</small>' + esc(r.temp) + '</div>';
  if (r.serv) facts += '<div class="fact"><small>Portionen</small>' + esc(r.serv) + '</div>';
  if (r.fn) facts += '<div class="fact"><small>' + (dv ? 'Programm' : 'Art') + '</small>' + esc(r.fn) + '</div>';
  var kicker = [dv ? dv.name : '', c ? c.name : '', !dv && g ? g.name : ''].filter(Boolean).join(' · ');
  showOverlay(sheet('close',

    '<div class="hero">' + visual(r, true) + '</div>' +
    '<div class="pad"><div class="kicker">' + esc(kicker || 'Allgemein') + '</div>' +
    '<h2>' + esc(r.title) + '</h2>' + (who ? '<p class="by">Eingetragen von ' + esc(who) + '</p>' : '') +
    (facts ? '<div class="facts">' + facts + '</div>' : '') +
    '<div class="cookrow"><button class="btn primary big" data-a="cook" data-id="' + esc(r.id) + '">Kochen</button></div>' +
    (setup.length ? '<div class="setup"><h3>So stellst du das Gerät ein</h3>' + (dv ? '<p class="dname">' + esc(dv.name) + '</p>' : '') +
      '<ul>' + setup.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></div>' : '') +
    '<h3>Zutaten</h3><ul class="ings">' + (r.ing || []).map(zutatHtml).join('') + '</ul>' +
    '<h3>Zubereitung</h3><ol class="steps">' + (r.steps || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
    '<div class="note">Zeiten und Temperaturen sind Richtwerte. Jedes Gerät gart etwas anders. Bitte zwischendurch nachsehen.</div>' +
    (canEdit(r) ? '<div class="row"><button class="btn" data-a="edit" data-id="' + esc(r.id) + '">Bearbeiten</button>' +
      '<button class="btn danger" data-a="del" data-id="' + esc(r.id) + '">Löschen</button></div>' : '') +
    '</div>', null, favBtn(r)));
}
function favBtn(r) {
  var on = !!favs()[r.id];
  return '<button class="btn favbtn' + (on ? ' on' : '') + '" data-a="fav" data-id="' + esc(r.id) + '" id="detailFav" style="color:var(--primary)">' +
    '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + HEART.replace(/^<svg[^>]*>|<\/svg>$/g, '') + '</svg>' +
    '<span style="color:var(--ink)">' + (on ? 'Favorit' : 'Merken') + '</span></button>';
}

/* ---------- Rezept eintragen / bearbeiten ---------- */
function devOptions(sel) {
  return '<option value="">Kein bestimmtes Gerät (Herd, Backofen …)</option>' + S.types.slice().sort(sortBy).map(function (t) {
    var ds = S.devices.filter(function (d) { return d.type === t.id; }).sort(sortBy);
    return ds.length ? '<optgroup label="' + esc(t.name) + '">' + ds.map(function (d) {
      return '<option value="' + esc(d.id) + '"' + (d.id === sel ? ' selected' : '') + '>' + esc(d.name) + '</option>';
    }).join('') + '</optgroup>' : '';
  }).join('');
}
function catOptions(devId, sel) {
  return catsOf(devId).map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === sel ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('');
}
function openForm(id) {
  var r = id ? byId(id) : null, t = curType(), cd = curDev() || (t ? devicesOfType(t.id)[0] : null);
  var devId = r ? r.device : cd ? cd.id : '';
  var catSel = r ? r.cat : (curDev() && ui.progs.length === 1 ? ui.progs[0] : '');
  var genSel = r ? r.gen : (ui.gens.length === 1 ? ui.gens[0] : '');
  formPhoto = { data: null, remove: false };
  ui.view = { type: 'form', id: id };
  showOverlay(sheet(r ? 'open' : 'close',
    '<form id="rf" class="form" autocomplete="off"' + (r ? ' data-id="' + esc(r.id) + '"' : '') + '><h2>' + (r ? 'Rezept bearbeiten' : 'Neues Rezept') + '</h2>' +
    (Cloud.on && !r ? '<p class="small">Dein Rezept sehen danach alle in der Familie.</p>' : '') +
    '<label>Name des Rezepts<input name="title" required maxlength="120" value="' + esc(r ? r.title : '') + '" placeholder="z. B. Omas Apfelkuchen"></label>' +
    '<div class="photo-box"><div class="prev" id="prev">' + (r ? visual(r, true) : placeholder('#F3E7D6', 'Noch kein Foto', 'photo')) + '</div>' +
    '<span class="filebtn btn">Foto auswählen<input type="file" accept="image/*" id="photoIn"></span>' +
    '<button type="button" class="btn ghost" data-a="rmPhoto"' + (r && photoOf(r) ? '' : ' hidden') + ' id="rmPhoto">Foto entfernen</button></div>' +
    '<label>Gerät<select name="device" id="fDev">' + devOptions(devId) + '</select></label>' +
    '<label id="catWrap"' + (devId ? '' : ' hidden') + '>Programm / Funktion am Gerät<select name="cat" id="fCat">' + (devId ? catOptions(devId, catSel) : '') + '</select></label>' +
    '<label>Art des Essens<small>Dafür steht es im Tab „Allgemein“</small><select name="gen"><option value="">Bitte wählen</option>' +
    catsOf('gen').map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === genSel ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select></label>' +
    '<div class="two"><label>Zeit in Minuten<input name="time" type="number" min="0" inputmode="numeric" value="' + esc(r && r.time ? r.time : '') + '"></label>' +
    '<label>Temperatur<input name="temp" value="' + esc(r ? r.temp : '') + '" placeholder="z. B. 200 °C"></label></div>' +
    '<label>Portionen<input name="serv" type="number" min="1" inputmode="numeric" value="' + esc(r && r.serv ? r.serv : '') + '"></label>' +
    '<label>Zutaten<small>Eine Zutat pro Zeile</small><textarea name="ing" placeholder="500 g Kartoffeln&#10;2 EL Öl&#10;Salz">' + esc(r ? (r.ing || []).join('\n') : '') + '</textarea></label>' +
    '<label>Zubereitung<small>Ein Schritt pro Zeile</small><textarea name="steps" placeholder="Kartoffeln schälen.&#10;Mit Öl mischen.&#10;Bei 200 °C garen.">' + esc(r ? (r.steps || []).join('\n') : '') + '</textarea></label>' +
    '<button class="btn primary big" type="submit">Speichern</button></form>', r ? '← Abbrechen' : '← Abbrechen'));
  if (r) $('#overlay .bar .btn').dataset.id = r.id;
}
function saveForm(form) {
  var fd = new FormData(form), id = form.dataset.id || null, r = id ? byId(id) : null;
  var lines = function (s) { return String(s || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); };
  var title = String(fd.get('title') || '').trim();
  if (!title) { toast('Bitte einen Namen eingeben.'); return; }
  var devId = String(fd.get('device') || '') || null, cat = devId ? String(fd.get('cat') || '') || null : null;
  var c = cat ? S.cats.find(function (x) { return x.device === devId && x.id === cat; }) : null;
  var data = {
    title: title, device: devId, cat: cat, gen: String(fd.get('gen') || '') || null, fn: c ? c.name : '',
    time: Number(fd.get('time')) || 0, temp: String(fd.get('temp') || '').trim(),
    serv: Number(fd.get('serv')) || 0, ing: lines(fd.get('ing')), steps: lines(fd.get('steps'))
  };
  if (r && (r.device !== devId || r.cat !== cat)) data.setup = null;
  var newId = r ? r.id : uid(), btn = form.querySelector('[type=submit]');
  btn.disabled = true; btn.textContent = 'Wird gespeichert …';
  var photoStep = Promise.resolve();
  if (formPhoto.data) {
    if (Cloud.on) photoStep = uploadPhoto(newId, formPhoto.data).then(function (url) { data.img = url; });
    else { photos[newId] = formPhoto.data; dbPut(newId, formPhoto.data); }
  } else if (formPhoto.remove) { data.img = null; delete photos[newId]; dbDel(newId); }
  photoStep.then(function () {
    return r ? store.update('recipes', { id: r.id }, data) :
      store.insert('recipes', Object.assign({ id: newId, start: false, img: null, setup: null }, data));
  }).then(function () {
    render(); openDetail(newId); toast('Gespeichert ✓');
  }).catch(function (e) {
    btn.disabled = false; btn.textContent = 'Speichern';
    if (!e.shown) toast(e.offline ? 'Keine Internetverbindung.' : 'Das Foto konnte nicht hochgeladen werden.');
  });
}

/* ---------- Kochmodus ---------- */
function startCook(id) {
  var r = byId(id); if (!r) return;
  var steps = [], setup = setupOf(r);
  if (setup.length) steps.push({ t: 'Gerät einstellen', list: setup });
  steps.push({ t: 'Zutaten bereitlegen', list: r.ing || [] });
  var first = steps.length;
  (r.steps || []).forEach(function (s, i) { steps.push({ t: 'Schritt ' + (i + 1) + ' von ' + r.steps.length, text: s }); });
  cook = { id: id, i: 0, steps: steps, first: first };
  requestWake(); renderCook();
}
function renderCook() {
  var r = byId(cook.id), s = cook.steps[cook.i], last = cook.i === cook.steps.length - 1;
  var body = s.list ? '<ul>' + s.list.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '<div class="ctext">' + esc(s.text) + '</div>';
  var hint = '';
  if (cook.i === cook.first && (r.temp || r.time)) hint = '<p class="hint">' + (r.fn ? esc(r.fn) + ' · ' : '') + (r.temp ? esc(r.temp) + ' · ' : '') + (r.time ? 'ca. ' + fmtTime(r.time) : '') + '</p>';
  showOverlay(
    '<div class="ctop"><span>' + esc(r.title) + '</span><button class="btn" data-a="endCook">Beenden</button></div>' +
    '<div class="prog"><i style="width:' + Math.round((cook.i + 1) / cook.steps.length * 100) + '%"></i></div>' +
    '<div class="cbody"><div class="ctitle">' + esc(s.t) + '</div>' + body + hint + '</div>' +
    '<div class="cnav"><button class="btn" data-a="cookPrev"' + (cook.i === 0 ? ' disabled' : '') + '>← Zurück</button>' +
    '<button class="btn primary" data-a="' + (last ? 'endCook' : 'cookNext') + '">' + (last ? 'Fertig' : 'Weiter →') + '</button></div>', 'cook');
  ui.view = { type: 'cook' };
}
function stopCook() { cook = null; releaseWake(); }
function requestWake() {
  try { if ('wakeLock' in navigator) navigator.wakeLock.request('screen').then(function (l) { wake = l; }).catch(quiet); } catch (e) { }
}
function releaseWake() { try { if (wake) wake.release(); } catch (e) { } wake = null; }

/* ---------- Meine Geräte (jeder wählt selbst) ---------- */
// „Meine Geräte“: nur die Geräte-Arten (Combi-Geräte, Slush-Eis, Grillen) als große Knöpfe.
// Wer eine Art wählt, bekommt alle Geräte dieser Art.
function openPicker(first) {
  ui.view = { type: 'picker', first: !!first };
  ui.pick = (S.me.devices || []).slice();
  showOverlay(sheet(first ? null : 'close',
    '<div class="form"><h2>' + (first ? 'Welche Geräte hast du?' : 'Meine Geräte') + '</h2>' +
    '<p>Tippe an, was du zu Hause hast. Oben siehst du dann nur diese Tabs. Im Tab „Allgemein“ stehen immer alle Rezepte.</p>' +
    '<div class="pick">' + S.types.slice().sort(sortBy).filter(function (t) { return typeDevIds(t.id).length; }).map(pickBtn).join('') + '</div>' +
    '<button class="btn primary big" data-a="savePick">Fertig</button></div>'));
}
function typeDevIds(tid) { return S.devices.filter(function (d) { return d.type === tid; }).map(function (d) { return d.id; }); }
function pickBtn(t) {
  var ids = typeDevIds(t.id), on = ids.some(function (id) { return ui.pick.indexOf(id) >= 0; });
  var n = S.recipes.filter(function (r) { return ids.indexOf(r.device) >= 0; }).length;
  return '<button class="pickbtn' + (on ? ' on' : '') + '" data-a="togglePick" data-id="' + esc(t.id) + '" aria-pressed="' + on + '">' +
    '<span class="tick" aria-hidden="true">' + (on ? '✓' : '') + '</span><span class="pname">' + esc(t.name) + '<small>' + n + ' Rezepte</small></span></button>';
}
function openNewDevice() {
  ui.view = { type: 'newdev' };
  showOverlay(sheet('pick',
    '<form id="ndf" class="form"><h2>Neues Gerät eintragen</h2>' +
    '<label>Was für ein Gerät?<select name="type" id="ndType">' + S.types.slice().sort(sortBy).map(function (t) {
      return '<option value="' + esc(t.id) + '">' + esc(t.name) + '</option>';
    }).join('') + '<option value="_neu">Etwas anderes …</option></select></label>' +
    '<label id="ndNewWrap" hidden>Name der Geräte-Art<small>So heißt dann der Tab oben, z. B. „Brotbackautomat“</small><input name="typeName" maxlength="30"></label>' +
    '<label>Marke und Modell<input name="name" required maxlength="40" placeholder="z. B. Ninja Foodi MAX"></label>' +
    '<button class="btn primary big" type="submit">Gerät anlegen</button></form>'));
}
function saveNewDevice(form) {
  var fd = new FormData(form), name = String(fd.get('name') || '').trim(), type = String(fd.get('type') || ''), tName = String(fd.get('typeName') || '').trim();
  if (!name) { toast('Bitte Marke und Modell eingeben.'); return; }
  if (type === '_neu' && !tName) { toast('Bitte einen Namen für die Geräte-Art eingeben.'); return; }
  var devId = uid(), p = Promise.resolve(type);
  if (type === '_neu') {
    var t = { id: uid(), name: tName, sort: S.types.length + 1 };
    p = store.insert('device_types', t).then(function () { return t.id; });
  }
  p.then(function (tid) {
    type = tid;
    return store.insert('devices', { id: devId, type: tid, name: name, sort: S.devices.length + 1 });
  }).then(function () {
    return store.insert('categories', { device: devId, id: 'rezepte', name: 'Rezepte', color: PALETTE[0], sort: 0, setup: '' });
  }).then(function () {
    var mine = (S.me.devices || []).concat([devId]);
    return saveMe({ devices: mine, setup_done: true });
  }).then(function () {
    ui.tab = type; ui.dev[type] = devId; clearFilter(); saveUi();
    render(); openManage(devId); toast('Gerät angelegt ✓ Jetzt Programme / Kategorien eintragen.');
  }).catch(quiet);
}

/* ---------- Gerät / Kategorien bearbeiten ---------- */
function openManage(devId) {
  var d = devId === 'gen' ? { id: 'gen', name: 'Allgemein' } : devById(devId);
  if (!d) return;
  ui.view = { type: 'manage', id: d.id };
  var cats = catsOf(d.id);
  showOverlay(sheet('saveManage',
    '<div class="form"><h2>' + (d.id === 'gen' ? 'Kategorien für „Allgemein“' : 'Gerät bearbeiten') + '</h2>' +
    (d.id === 'gen' ? '' : '<label>Marke und Modell<input id="mName" value="' + esc(d.name) + '" maxlength="40"></label>') +
    '<div><strong>' + (d.id === 'gen' ? 'Kategorien' : 'Programme / Kategorien') + '</strong><small style="display:block;color:var(--muted);margin:2px 0 8px">Namen ändern oder löschen</small>' +
    '<div style="display:grid;gap:8px">' + cats.map(function (c) {
      return '<div class="catrow" data-cid="' + esc(c.id) + '"><input class="cname" value="' + esc(c.name) + '" maxlength="30" aria-label="Name">' +
        '<button class="btn danger" data-a="delCat" data-id="' + esc(c.id) + '" aria-label="Löschen"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>';
    }).join('') + '</div><div class="row"><button class="btn" data-a="addCat">Kategorie hinzufügen</button></div></div>' +
    (d.id !== 'gen' && isOwner() ? '<button class="btn danger" data-a="delDevice">Dieses Gerät löschen</button>' : '') +
    '<button class="btn primary big" data-a="saveManage">Fertig</button></div>', '← Fertig'));
}
function applyManage() {
  var id = ui.view && ui.view.id, jobs = [];
  if (!id) return Promise.resolve();
  var d = devById(id), n = $('#mName');
  if (d && n && n.value.trim() && n.value.trim() !== d.name) jobs.push(store.update('devices', { id: id }, { name: n.value.trim() }));
  document.querySelectorAll('.catrow').forEach(function (row) {
    var c = S.cats.find(function (x) { return x.device === id && x.id === row.dataset.cid; });
    var v = row.querySelector('.cname').value.trim();
    if (c && v && v !== c.name) {
      jobs.push(store.update('categories', { device: id, id: c.id }, { name: v }).then(function () {
        if (id !== 'gen') return store.update('recipes', { device: id, cat: c.id }, { fn: v }, true);
      }));
    }
  });
  return Promise.all(jobs);
}

/* ---------- Menü ---------- */
function openSettings() {
  ui.view = { type: 'settings' };
  var d = curDev(), waiting = Cloud.on && isOwner() ? (S.people || []).filter(function (p) { return !p.approved; }).length : 0;
  var mine = myDevices().map(function (x) { return x.name; }).join(', ') || 'noch keine';
  var h = '<div class="form"><h2>Menü</h2>';
  if (Cloud.on) h += '<div class="who">Angemeldet als <strong>' + esc(S.me.name) + '</strong> · ' + roleName(S.me.role) + '</div>';
  else h += '<div class="who">Benutzer: <strong>' + esc(S.me.name) + '</strong></div><button class="btn" data-a="switchUser">Benutzer wechseln</button>';
  if (Cloud.on && isOwner()) h += '<button class="btn accent big" data-a="admin">Übersicht für den Besitzer' + (waiting ? ' · ' + waiting + ' warten' : '') + '</button>';
  h += '<h3>Familie einladen</h3><p>Schick diesen Link, z. B. per WhatsApp. Wer ihn öffnet, kann die App mit einem Knopf installieren' + (Cloud.on ? ' und sich ein Konto erstellen' : '') + '.</p>' +
    '<p><strong style="word-break:break-all">' + esc(installUrl()) + '</strong></p>' +
    '<button class="btn primary" data-a="share">Link teilen</button>' +
    (installEvt ? '<button class="btn" data-a="install">App auf diesem Gerät installieren</button>' : '');
  h += '<h3>Meine Geräte</h3><p>' + esc(mine) + '</p><button class="btn" data-a="pick">Geräte auswählen</button>';
  if (d ? canEdit(d) : isEditor()) h += '<button class="btn" data-a="manage" data-id="' + esc(d ? d.id : 'gen') + '">' + (d ? '„' + esc(d.name) + '“ bearbeiten' : 'Kategorien von „Allgemein“ bearbeiten') + '</button>';
  h += '<h3>Nur für mich</h3>' +
    '<label>Name der App (sieht nur du)<input id="sName" value="' + esc(S.me.app_name || 'Rezepte') + '" maxlength="30"></label>' +
    '<button class="btn" data-a="saveName">Namen speichern</button>';
  if (Cloud.on) {
    h += '<label>Mein Name (sehen die anderen)<small>Anmelden kannst du dich weiter mit „' + esc((S.me.username || '').replace(/\./g, ' ')) + '“.</small><input id="sMe" value="' + esc(S.me.name) + '" maxlength="40"></label>' +
      '<button class="btn" data-a="saveMe">Meinen Namen speichern</button>' +
      '<label>Neues Passwort<input id="sPw" type="password" minlength="6" autocomplete="new-password"></label>' +
      '<button class="btn" data-a="savePw">Passwort ändern</button>' +
      '<button class="btn danger" data-a="logout">Abmelden</button>';
  }
  h += '<h3>Sicherung</h3><p>Alle Rezepte als Datei speichern. Gut für den Notfall.</p>' +
    '<button class="btn" data-a="export">Sicherung herunterladen</button>';
  if (!Cloud.on) h += '<span class="filebtn btn" style="text-align:center">Sicherung einspielen<input type="file" accept=".json,application/json" id="importIn"></span>';
  if (!Cloud.on || isOwner()) h += '<h3>Startrezepte</h3><button class="btn" data-a="restoreStart">Fehlende Startrezepte wieder hinzufügen</button>';
  h += '<div class="note">Alle Zeiten und Temperaturen in den Rezepten sind Richtwerte.</div></div>';
  showOverlay(sheet('close', h));
}
function doExport() {
  var data = { app: 'rezepte', version: 2, exported: new Date().toISOString(), data: S, photos: Cloud.on ? {} : photos };
  var blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = 'rezepte-sicherung-' + new Date().toISOString().slice(0, 10) + '.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  toast('Sicherung wurde heruntergeladen ✓');
}
function doImport(file) {
  file.text().then(function (t) {
    var j = JSON.parse(t);
    if (!(j.data && j.data.recipes) && !(j.state && j.state.recipes)) throw new Error('bad');
    if (!confirm('Alle jetzigen Rezepte auf diesem Gerät werden durch die Sicherung ersetzt. Fortfahren?')) return;
    if (j.data) localStorage.setItem(LOCAL_KEY, JSON.stringify(j.data));
    else { localStorage.setItem(OLD_KEY, JSON.stringify(j.state)); localStorage.removeItem(LOCAL_KEY); }
    return dbClear().then(function () { Object.keys(j.photos || {}).forEach(function (k) { dbPut(k, j.photos[k]); }); location.reload(); });
  }).catch(function () { alert('Diese Datei konnte nicht gelesen werden. Ist es eine Rezepte-Sicherung?'); });
}

/* ---------- Übersicht für den Besitzer ---------- */
function openAdmin() {
  ui.view = { type: 'admin' };
  showOverlay(sheet('settings', '<div class="form"><h2>Übersicht</h2><div id="adm"><p>Wird geladen …</p></div></div>', '← Menü'));
  Promise.all([
    Cloud.get('profiles?select=*&order=created_at'),
    Cloud.get('changes?select=*&order=at.desc&limit=30'),
    Cloud.get('errors?select=*&order=at.desc&limit=20')
  ]).then(function (a) {
    S.people = a[0]; saveCache();
    var people = a[0], ch = a[1], er = a[2], h = '';
    var wait = people.filter(function (p) { return !p.approved; });
    if (wait.length) {
      h += '<h3>Warten auf Freischaltung</h3><div class="alist">' + wait.map(function (p) {
        return '<div class="aitem"><div><b>' + esc(p.name) + '</b><small>angemeldet als „' + esc(p.username.replace(/\./g, ' ')) + '“ · ' + fmtDate(p.created_at) + '</small></div>' +
          '<div class="arow"><button class="btn primary" data-a="approve" data-id="' + p.id + '">Freischalten</button>' +
          '<button class="btn danger" data-a="removeUser" data-id="' + p.id + '">Ablehnen</button></div></div>';
      }).join('') + '</div>';
    }
    h += '<h3>Familie (' + people.filter(function (p) { return p.approved; }).length + ')</h3><div class="alist">' + people.filter(function (p) { return p.approved; }).map(function (p) {
      var devs = (p.devices || []).map(function (id) { var d = devById(id); return d ? d.name : ''; }).filter(Boolean).join(', ') || 'keine Geräte gewählt';
      var self = p.id === S.me.id;
      return '<div class="aitem"><div><b>' + esc(p.name) + '</b> · ' + roleName(p.role) + '<small>Geräte: ' + esc(devs) + '</small><small>zuletzt da: ' + fmtDate(p.last_seen) + '</small></div>' +
        '<div class="arow">' + (self ? '' : '<button class="btn" data-a="viewAs" data-id="' + p.id + '">So sieht es ' + esc(p.name) + '</button>') +
        (self ? '' : '<button class="btn" data-a="setRole" data-id="' + p.id + '">' + (p.role === 'editor' ? 'Recht „alles bearbeiten“ wegnehmen' : 'Darf alles bearbeiten') + '</button>') +
        (self ? '' : '<button class="btn" data-a="resetPw" data-id="' + p.id + '">Neues Passwort geben</button>') +
        (self ? '' : '<button class="btn danger" data-a="removeUser" data-id="' + p.id + '">Entfernen</button>') + '</div></div>';
    }).join('') + '</div>';
    h += '<h3>Geräte</h3><div class="alist">' + S.devices.slice().sort(sortBy).map(function (d) {
      var t = S.types.find(function (x) { return x.id === d.type; });
      var users = people.filter(function (p) { return (p.devices || []).indexOf(d.id) >= 0; }).map(function (p) { return p.name; });
      return '<div class="aitem"><div><b>' + esc(d.name) + '</b> · ' + esc(t ? t.name : '') + '<small>' + S.recipes.filter(function (r) { return r.device === d.id; }).length +
        ' Rezepte · benutzt von: ' + esc(users.join(', ') || 'niemand') + '</small></div>' +
        '<div class="arow"><button class="btn" data-a="manage" data-id="' + esc(d.id) + '">Bearbeiten</button></div></div>';
    }).join('') + '</div>';
    h += '<h3>Letzte Änderungen</h3>' + (ch.length ? '<ul class="log">' + ch.map(function (c) {
      return '<li><small>' + fmtDate(c.at) + '</small> ' + esc(c.user_name || '?') + ' hat „' + esc(c.title) + '“ ' +
        (c.action === 'neu' ? 'eingetragen' : c.action === 'gelöscht' ? 'gelöscht' : 'geändert') + '</li>';
    }).join('') + '</ul>' : '<p>Noch nichts.</p>');
    h += '<h3>Fehlermeldungen</h3>' + (er.length ? '<p class="small">Wenn bei jemandem etwas schiefgeht, steht es hier.</p><ul class="log">' + er.map(function (e) {
      return '<li><small>' + fmtDate(e.at) + ' · ' + esc(personName(e.user_id) || '?') + '</small> ' + esc(e.message) + '</li>';
    }).join('') + '</ul><button class="btn" data-a="clearErrors">Liste leeren</button>' : '<p>Keine. Alles in Ordnung.</p>');
    var box = $('#adm'); if (box) box.innerHTML = h;
  }).catch(function (e) {
    var box = $('#adm'); if (box) box.innerHTML = '<p>Konnte nicht geladen werden: ' + esc(e.message) + '</p>';
  });
}
function adminCall(fn, args, msg) {
  return Cloud.rpc(fn, args).then(function () { if (msg) toast(msg); openAdmin(); }).catch(function (e) { alert('Hat nicht geklappt: ' + e.message); });
}

/* ---------- Fehler an den Besitzer melden ---------- */
var errCount = 0;
function logError(msg) {
  try { console.error(msg); } catch (e) { }
  if (!Cloud.on || !S || !S.me || !S.me.approved || errCount++ > 5) return;
  Cloud.post('errors', { message: String(msg).slice(0, 590), ua: navigator.userAgent.slice(0, 290), page: location.pathname.slice(0, 190) }, 'return=minimal').catch(quiet);
}
window.addEventListener('error', function (e) { logError((e.message || 'Fehler') + ' (' + String(e.filename || '').split('/').pop() + ':' + e.lineno + ')'); });
window.addEventListener('unhandledrejection', function (e) {
  var r = e.reason; if (r && (r.shown || r.offline)) return;
  logError('Promise: ' + (r && r.message || r));
});

/* ---------- Klicks ---------- */
function installUrl() { return location.href.replace(/[#?].*$/, '').replace(/index\.html$/, '').replace(/\/?$/, '/') + 'installieren.html'; }
var actions = {
  tab: function (el) { ui.tab = el.dataset.id; clearFilter(); saveUi(); render(); },
  model: function (el) { var t = curType(); if (t) ui.dev[t.id] = el.dataset.id; clearFilter(); saveUi(); render(); },
  allf: function () { clearFilter(); renderChips(); renderGrid(); },
  clearq: function () { ui.q = ''; $('#q').value = ''; renderGrid(); $('#q').focus(); },
  sugg: function (el) { ui.q = el.dataset.id || ''; $('#q').value = ui.q; renderGrid(); },
  favf: function () { ui.fav = !ui.fav; renderChips(); renderGrid(); },
  gen: function (el) { var i = ui.gens.indexOf(el.dataset.id); if (i >= 0) ui.gens.splice(i, 1); else ui.gens.push(el.dataset.id); renderChips(); renderGrid(); },
  prog: function (el) { var i = ui.progs.indexOf(el.dataset.id); if (i >= 0) ui.progs.splice(i, 1); else ui.progs.push(el.dataset.id); renderChips(); renderGrid(); },
  open: function (el) { if (el.dataset.id) openDetail(el.dataset.id); },
  close: closeOverlay,
  new: function () { openForm(null); },
  edit: function (el) { openForm(el.dataset.id); },
  fav: function (el, e) { e.stopPropagation(); toggleFav(el.dataset.id); },
  del: function (el) {
    var r = byId(el.dataset.id);
    if (r && confirm('„' + r.title + '“ wirklich löschen? Dann ist es für alle weg. Das kann nicht rückgängig gemacht werden.')) {
      store.remove('recipes', { id: r.id }).then(function () {
        delete photos[r.id]; dbDel(r.id); closeOverlay(); render(); toast('Rezept gelöscht');
      }).catch(quiet);
    }
  },
  rmPhoto: function () {
    formPhoto.data = null; formPhoto.remove = true;
    $('#prev').innerHTML = placeholder('#F3E7D6', 'Noch kein Foto', 'photo');
    $('#rmPhoto').hidden = true;
  },
  cook: function (el) { startCook(el.dataset.id); },
  cookNext: function () { if (cook && cook.i < cook.steps.length - 1) { cook.i++; renderCook(); } },
  cookPrev: function () { if (cook && cook.i > 0) { cook.i--; renderCook(); } },
  endCook: function () { var id = cook && cook.id; stopCook(); if (id) openDetail(id); else closeOverlay(); },
  pick: function () { openPicker(false); },
  togglePick: function (el) {
    var t = S.types.find(function (x) { return x.id === el.dataset.id; }); if (!t) return;
    var ids = typeDevIds(t.id), on = ids.some(function (id) { return ui.pick.indexOf(id) >= 0; });
    ui.pick = ui.pick.filter(function (id) { return ids.indexOf(id) < 0; });
    if (!on) ui.pick = ui.pick.concat(ids);
    el.outerHTML = pickBtn(t);
  },
  savePick: function () {
    var before = S.me.devices || [], added = ui.pick.filter(function (id) { return before.indexOf(id) < 0; });
    saveMe({ devices: ui.pick.slice(), setup_done: true }).then(function () {
      if (added.length) { var d = devById(added[0]); if (d) { ui.tab = d.type; ui.dev[d.type] = null; clearFilter(); saveUi(); } }
      closeOverlay(); render(); toast('Gespeichert ✓');
    }).catch(quiet);
  },
  newDevice: openNewDevice,
  manage: function (el) { openManage(el.dataset.id || (curDev() ? curDev().id : 'gen')); },
  saveManage: function () { applyManage().then(function () { closeOverlay(); render(); }).catch(quiet); },
  addCat: function () {
    var id = ui.view.id;
    applyManage().then(function () {
      var n = catsOf(id).length;
      return store.insert('categories', { device: id, id: uid(), name: 'Neue Kategorie', color: PALETTE[n % PALETTE.length], sort: n, setup: '' });
    }).then(function () { openManage(id); }).catch(quiet);
  },
  delCat: function (el) {
    var id = ui.view.id, c = S.cats.find(function (x) { return x.device === id && x.id === el.dataset.id; });
    if (!c) return;
    if (catsOf(id).length < 2) { toast('Eine Kategorie muss bleiben.'); return; }
    if (!confirm('Kategorie „' + c.name + '“ löschen? Die Rezepte bleiben erhalten, haben dann aber keine Kategorie.')) return;
    store.update('recipes', id === 'gen' ? { gen: c.id } : { device: id, cat: c.id }, id === 'gen' ? { gen: null } : { cat: null }, true)
      .then(function () { return store.remove('categories', { device: id, id: c.id }); })
      .then(function () { clearFilter(); openManage(id); }).catch(quiet);
  },
  delDevice: function () {
    var d = devById(ui.view.id); if (!d) return;
    if (!confirm('Das Gerät „' + d.name + '“ löschen? Seine Rezepte bleiben unter „Allgemein“ erhalten.')) return;
    var p = Cloud.on ? Promise.resolve() : store.update('recipes', { device: d.id }, { device: null, cat: null }, true);
    p.then(function () { return store.remove('categories', { device: d.id }, true); })
      .then(function () { return store.remove('devices', { id: d.id }); })
      .then(function () {
        S.recipes.forEach(function (r) { if (r.device === d.id) { r.device = null; r.cat = null; } });
        return saveMe({ devices: (S.me.devices || []).filter(function (x) { return x !== d.id; }) });
      })
      .then(function () { closeOverlay(); render(); toast('Gerät gelöscht'); }).catch(quiet);
  },
  settings: openSettings,
  saveName: function () {
    var v = $('#sName').value.trim(); if (!v) return;
    saveMe({ app_name: v }).then(function () { render(); toast('Name gespeichert ✓'); }).catch(quiet);
  },
  saveMe: function () {
    var v = $('#sMe').value.trim(); if (!v) return;
    saveMe({ name: v }).then(function () {
      var p = (S.people || []).find(function (x) { return x.id === S.me.id; }); if (p) p.name = v;
      toast('Gespeichert ✓');
    }).catch(quiet);
  },
  savePw: function () {
    var v = $('#sPw').value;
    if (v.length < 6) { toast('Das Passwort braucht mindestens 6 Zeichen.'); return; }
    Cloud.setPassword(v).then(function () { $('#sPw').value = ''; toast('Passwort geändert ✓'); })
      .catch(function (e) { toast(authMsg(e)); });
  },
  logout: function () {
    if (S && !confirm('Wirklich abmelden?')) return;
    Cloud.signOut(); S = null; ui.viewAs = null;
    try { localStorage.removeItem(CACHE_KEY); } catch (e) { }
    $('#grid').innerHTML = ''; $('#chips').innerHTML = ''; $('#tabs').innerHTML = ''; $('#models').hidden = true;
    showLogin('in');
  },
  loginMode: function (el) { showLogin(el.dataset.id); },
  recheck: function () { closeOverlay(); bootCloud(); },
  export: doExport,
  restoreStart: function () {
    if (Cloud.on) {
      toast('Wird geprüft …');
      seedCloud().then(loadCloud).then(function (d) { var n = d.recipes.length - S.recipes.length; afterLoad(d); toast(n > 0 ? n + ' Rezepte hinzugefügt ✓' : 'Es fehlt nichts.'); })
        .catch(function (e) { toast('Hat nicht geklappt: ' + e.message); });
      return;
    }
    var n = addMissingStart(S, true); saveLocal(); render();
    toast(n ? n + ' Rezepte hinzugefügt ✓' : 'Es fehlt nichts.');
  },
  share: function () {
    var data = { title: 'Unsere Rezepte', text: 'Unsere Familien-Rezepte als App. Link öffnen und auf „App installieren“ tippen:', url: installUrl() };
    if (navigator.share) { navigator.share(data).catch(quiet); return; }
    var fallback = function () { prompt('Diesen Link kopieren und verschicken:', data.url); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(data.url).then(function () { toast('Link kopiert ✓ Jetzt z. B. in WhatsApp einfügen.'); }, fallback);
    else fallback();
  },
  install: function () { if (installEvt) { installEvt.prompt(); installEvt = null; } },
  useUser: function (el) { switchTo(el.dataset.id); },
  switchUser: function () { closeOverlay(); showWho(); },
  hideBanner: function () { try { localStorage.setItem('rezepte_banner_aus', '1'); } catch (e) { } $('#instBanner').hidden = true; },
  admin: openAdmin,
  approve: function (el) { adminCall('set_member', { uid: el.dataset.id, ok: true, new_role: 'member' }, 'Freigeschaltet ✓'); },
  setRole: function (el) {
    var p = S.people.find(function (x) { return x.id === el.dataset.id; }); if (!p) return;
    adminCall('set_member', { uid: p.id, ok: true, new_role: p.role === 'editor' ? 'member' : 'editor' }, 'Gespeichert ✓');
  },
  removeUser: function (el) {
    var p = S.people.find(function (x) { return x.id === el.dataset.id; }); if (!p) return;
    if (confirm('Konto von „' + p.name + '“ löschen? Die Rezepte von ' + p.name + ' bleiben erhalten.')) adminCall('remove_member', { uid: p.id }, 'Konto gelöscht');
  },
  resetPw: function (el) {
    var p = S.people.find(function (x) { return x.id === el.dataset.id; }); if (!p) return;
    var pw = prompt('Neues Passwort für ' + p.name + ' (mindestens 6 Zeichen):');
    if (pw == null) return;
    if (pw.length < 6) { alert('Das Passwort braucht mindestens 6 Zeichen.'); return; }
    Cloud.rpc('set_password', { uid: p.id, pw: pw }).then(function () { alert('Fertig. Sag ' + p.name + ' das neue Passwort.'); })
      .catch(function (e) { alert('Hat nicht geklappt: ' + e.message); });
  },
  viewAs: function (el) {
    var p = S.people.find(function (x) { return x.id === el.dataset.id; }); if (!p) return;
    Cloud.get('favorites?select=recipe_id&user_id=eq.' + p.id).then(function (rows) {
      var f = {}; rows.forEach(function (x) { f[x.recipe_id] = 1; });
      ui.viewAs = { p: p, favs: f }; ui.tab = 'gen'; clearFilter();
      closeOverlay(); render(); window.scrollTo(0, 0);
    }).catch(function (e) { toast('Hat nicht geklappt: ' + e.message); });
  },
  endViewAs: function () { ui.viewAs = null; clearFilter(); render(); },
  clearErrors: function () { Cloud.del('errors?id=gt.0').then(openAdmin).catch(function (e) { toast(e.message); }); }
};

document.addEventListener('click', function (e) {
  var el = e.target.closest('[data-a]');
  if (el && actions[el.dataset.a]) { e.preventDefault(); actions[el.dataset.a](el, e); }
});
document.addEventListener('keydown', function (e) {
  if (cook) {
    if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); actions.cookNext(); }
    if (e.key === 'ArrowLeft') actions.cookPrev();
    if (e.key === 'Escape') actions.endCook();
    return;
  }
  var locked = ui.view && (ui.view.type === 'login' || ui.view.type === 'msg' || (ui.view.type === 'picker' && ui.view.first));
  if (e.key === 'Escape' && !$('#overlay').hidden && !locked) closeOverlay();
  if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('card')) openDetail(e.target.dataset.id);
});
document.addEventListener('submit', function (e) {
  var f = e.target;
  if (f.id === 'rf') { e.preventDefault(); saveForm(f); }
  if (f.id === 'lf') { e.preventDefault(); doLogin(f); }
  if (f.id === 'ndf') { e.preventDefault(); saveNewDevice(f); }
  if (f.id === 'nuf') { e.preventDefault(); newLocalUser(f); }
});
document.addEventListener('change', function (e) {
  var t = e.target;
  if (t.id === 'photoIn' && t.files[0]) {
    resizeImage(t.files[0], 1000).then(function (data) {
      formPhoto.data = data; formPhoto.remove = false;
      $('#prev').innerHTML = '<img src="' + data + '" alt="Vorschau">'; $('#rmPhoto').hidden = false;
    }).catch(function () { toast('Dieses Bild konnte nicht geladen werden.'); });
  }
  if (t.id === 'importIn' && t.files[0]) doImport(t.files[0]);
  if (t.id === 'fDev') { $('#fCat').innerHTML = t.value ? catOptions(t.value, '') : ''; $('#catWrap').hidden = !t.value; }
  if (t.id === 'ndType') $('#ndNewWrap').hidden = t.value !== '_neu';
  if (t.id === 'showPw') $('#pw').type = t.checked ? 'text' : 'password';
});
$('#q').addEventListener('input', function (e) { ui.q = e.target.value; renderGrid(); });
// Lupe oder „Suchen“ auf der Tastatur: Tastatur schließen und zu den Treffern springen.
$('#searchForm').addEventListener('submit', function (e) {
  e.preventDefault();
  var inp = $('#q');
  if (!inp.value.trim()) { inp.focus(); return; }
  ui.q = inp.value; renderGrid();
  inp.blur();
  setTimeout(function () { var h = $('#hits'); if (h) h.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 250);
});
window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); installEvt = e; });
document.addEventListener('visibilitychange', function () {
  if (document.visibilityState !== 'visible') return;
  if (cook) requestWake();
  // Zurück in der App: neue Rezepte der anderen holen (höchstens einmal pro Minute).
  if (Cloud.on && S && Cloud.user() && !ui.view && Date.now() - loadedAt > 60000) {
    loadCloud().then(function (d) { if (!ui.view) afterLoad(d); }).catch(quiet);
  }
});
// Hinweis „Als App installieren“: nur am Handy im Browser, nicht in der installierten App.
(function () {
  var standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  var mobile = /Android|iPhone|iPad|iPod/.test(navigator.userAgent);
  var off = false; try { off = localStorage.getItem('rezepte_banner_aus') === '1'; } catch (e) { }
  if (!standalone && mobile && !off) $('#instBanner').hidden = false;
})();

/* ---------- Start ---------- */
photosReady = openDb().then(function (d) { idb = d; return dbAll(); }).then(function (all) { photos = all; });
if (Cloud.on) bootCloud();
else {
  S = loadLocal(); saveLocal();
  if (S.me) render(); else showWho();
  photosReady.then(function () { if (S.me) renderGrid(); });
}
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  // Wenn eine neue Version übernimmt, einmal neu laden, damit sie sofort sichtbar ist.
  var hadController = !!navigator.serviceWorker.controller, reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (hadController && !reloaded && !(ui.view && ui.view.type === 'form')) { reloaded = true; location.reload(); }
  });
  navigator.serviceWorker.register('sw.js').then(function (reg) { return reg.update(); }).catch(quiet);
}
