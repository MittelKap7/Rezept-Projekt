'use strict';
/* Rezepte-App: alles läuft im Browser, Daten bleiben auf dem Gerät. */

var $ = function (s) { return document.querySelector(s); };
var esc = function (s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
};
var LS_KEY = 'rezepte_state_v1';
var PALETTE = ['#E8833A', '#B5472E', '#D9A441', '#6B8F4E', '#4F8A99', '#B8577A', '#8A6BB0', '#5E7B8C'];
// Einstellung am Ninja: beim Rezept gespeichert, sonst Standard der Kategorie (Funktion).
function setupOf(r) {
  if (r.setup && r.setup.length) return r.setup;
  if (r.dev === 'ninja' && typeof NINJA_SETUP !== 'undefined' && NINJA_SETUP[r.cat]) return NINJA_SETUP[r.cat].split('|');
  return [];
}

var state, photos = {}, db = null;
var ui = { cat: 'all', q: '', view: null };
var cook = null, wake = null, formPhoto = null, installEvt = null;

/* ---------- Speicher ---------- */
function uid() { return 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

function loadState() {
  try {
    var s = JSON.parse(localStorage.getItem(LS_KEY));
    if (s && s.devices && s.devices.length && s.recipes) return s;
  } catch (e) { /* ignorieren */ }
  return buildDefaultState();
}
function save() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(state)); }
  catch (e) { toast('Speichern hat nicht geklappt. Bitte eine Sicherung exportieren.'); }
}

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
    if (!db) return res({});
    var out = {}, tx = db.transaction('p');
    tx.objectStore('p').openCursor().onsuccess = function (e) {
      var c = e.target.result;
      if (c) { out[c.key] = c.value; c.continue(); }
    };
    tx.oncomplete = function () { res(out); };
    tx.onerror = function () { res(out); };
  });
}
function dbPut(k, v) { if (db) db.transaction('p', 'readwrite').objectStore('p').put(v, k); }
function dbDel(k) { if (db) db.transaction('p', 'readwrite').objectStore('p').delete(k); }
function dbClear() {
  return new Promise(function (res) {
    if (!db) return res();
    var tx = db.transaction('p', 'readwrite'); tx.objectStore('p').clear();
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

/* ---------- Hilfsfunktionen ---------- */
function dev() { return state.devices.find(function (d) { return d.id === state.sel; }) || state.devices[0]; }
function byId(id) { return state.recipes.find(function (r) { return r.id === id; }); }
function catOf(r) {
  var d = state.devices.find(function (x) { return x.id === r.dev; }) || dev();
  return d.categories.find(function (c) { return c.id === r.cat; }) || { id: '', name: 'Ohne Kategorie', emoji: '🍽️', color: '#8C7B6B' };
}
function photoOf(r) { return photos[r.id] || r.img || null; }
function fmtTime(m) {
  m = Number(m) || 0; if (!m) return '';
  if (m < 60) return m + ' Min.';
  var h = Math.floor(m / 60), r = m % 60;
  return h + ' Std.' + (r ? ' ' + r + ' Min.' : '');
}
function toast(msg) {
  var t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(function () { t.hidden = true; }, 3200);
}
var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-9.2-8.6C1.3 8.4 3 5 6.4 5c2 0 3.3 1.1 4.1 2.3h3c.8-1.2 2.1-2.3 4.1-2.3C21 5 22.7 8.4 21.2 11.4 19 15.6 12 20 12 20z" stroke-linejoin="round"/></svg>';
function placeholder(color, text, cls) {
  return '<div class="ph' + (cls ? ' ' + cls : '') + '" style="--c:' + esc(color) + '"><span>' + esc(text) + '</span></div>';
}
function visual(r, big) {
  var p = photoOf(r), c = catOf(r);
  if (p) return '<img src="' + esc(p) + '" alt="' + esc(r.title) + '"' + (big ? '' : ' loading="lazy"') + '>';
  return placeholder(c.color || '#C8553D', (r.title || '?').trim().charAt(0).toUpperCase());
}

/* ---------- Anzeige: Hauptseite ---------- */
function render() {
  $('#appName').textContent = state.appName;
  document.title = state.appName;
  renderTabs(); renderChips(); renderGrid();
}
function renderTabs() {
  // Bereiche (z. B. Ninja Combi) immer zeigen; neue Bereiche legt man über das Menü an.
  var t = $('#tabs');
  t.innerHTML = state.devices.map(function (d) {
    return '<button class="tab' + (d.id === state.sel ? ' on' : '') + '" data-a="tab" data-id="' + esc(d.id) + '">' + esc(d.name) + '</button>';
  }).join('') + '<button class="tab add" data-a="addDevice" aria-label="Neuen Bereich anlegen">+ Neu</button>';
}
function renderChips() {
  var d = dev();
  var mine = state.recipes.filter(function (r) { return r.dev === d.id; });
  var count = function (fn) { return mine.filter(fn).length; };
  var chip = function (id, name, n) {
    return '<button class="chip' + (ui.cat === id ? ' on' : '') + '" data-a="cat" data-id="' + esc(id) + '">' +
      esc(name) + ' <span class="count">' + n + '</span></button>';
  };
  var h = chip('all', 'Alle', mine.length);
  h += chip('fav', 'Favoriten', count(function (r) { return r.fav; }));
  h += d.categories.map(function (c) {
    return chip(c.id, c.name, count(function (r) { return r.cat === c.id; }));
  }).join('');
  $('#chips').innerHTML = h;
}
function filtered() {
  var q = ui.q.trim().toLowerCase();
  return state.recipes.filter(function (r) {
    if (r.dev !== state.sel) return false;
    if (ui.cat === 'fav' && !r.fav) return false;
    if (ui.cat !== 'all' && ui.cat !== 'fav' && r.cat !== ui.cat) return false;
    if (q) {
      var hay = [r.title, r.fn].concat(r.ing || []).join(' ').toLowerCase();
      if (hay.indexOf(q) < 0) return false;
    }
    return true;
  });
}
function renderGrid() {
  var list = filtered();
  if (!list.length) {
    $('#grid').innerHTML = '<div class="empty">' + (ui.q ? 'Nichts gefunden. Versuch es mit einem anderen Wort.' :
      ui.cat === 'fav' ? 'Noch keine Favoriten. Tippe bei einem Rezept auf das Herz.' :
        'Hier ist noch nichts. Tippe unten auf „Neues Rezept“.') + '</div>';
    return;
  }
  $('#grid').innerHTML = list.map(function (r) {
    var meta = [];
    if (r.time) meta.push(fmtTime(r.time));
    if (r.temp) meta.push(esc(r.temp));
    if (r.fn) meta.push(esc(r.fn));
    return '<article class="card" data-a="open" data-id="' + esc(r.id) + '" tabindex="0" role="button">' +
      '<div class="pic">' + visual(r) + '</div>' +
      '<button class="heart' + (r.fav ? ' on' : '') + '" data-a="fav" data-id="' + esc(r.id) + '" aria-label="Favorit" aria-pressed="' + !!r.fav + '">' + HEART + '</button>' +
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

function openDetail(id) {
  var r = byId(id); if (!r) return;
  ui.view = { type: 'detail', id: id };
  var facts = '';
  if (r.time) facts += '<div class="fact"><small>Zeit</small>' + fmtTime(r.time) + '</div>';
  if (r.temp) facts += '<div class="fact"><small>Temperatur</small>' + esc(r.temp) + '</div>';
  if (r.serv) facts += '<div class="fact"><small>Portionen</small>' + esc(r.serv) + '</div>';
  if (r.fn) facts += '<div class="fact"><small>Funktion</small>' + esc(r.fn) + '</div>';
  var c = catOf(r), setup = setupOf(r);
  showOverlay(
    '<div class="sheet"><div class="bar"><button class="btn ghost" data-a="close">← Zurück</button>' +
    favBtn(r) + '</div>' +
    '<div class="hero">' + visual(r, true) + '</div>' +
    '<div class="pad"><div class="kicker">' + esc(c.name) + '</div>' +
    '<h2>' + esc(r.title) + '</h2>' + (facts ? '<div class="facts">' + facts + '</div>' : '') +
    '<div class="cookrow"><button class="btn primary big" data-a="cook" data-id="' + esc(r.id) + '">Kochen</button></div>' +
    (setup.length ? '<div class="setup"><h3>So stellst du den Ninja ein</h3><ul>' + setup.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></div>' : '') +
    '<h3>Zutaten</h3><ul class="ings">' + (r.ing || []).map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul>' +
    '<h3>Zubereitung</h3><ol class="steps">' + (r.steps || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
    '<div class="note">Zeiten und Temperaturen sind Richtwerte. Jedes Gerät gart etwas anders. Bitte zwischendurch nachsehen.</div>' +
    '<div class="row"><button class="btn" data-a="edit" data-id="' + esc(r.id) + '">Bearbeiten</button>' +
    '<button class="btn danger" data-a="del" data-id="' + esc(r.id) + '">Löschen</button></div></div></div>');
}
function favBtn(r) {
  return '<button class="btn favbtn' + (r.fav ? ' on' : '') + '" data-a="fav" data-id="' + esc(r.id) + '" id="detailFav" style="color:var(--primary)">' +
    '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + HEART.replace(/^<svg[^>]*>|<\/svg>$/g, '') + '</svg>' +
    '<span style="color:var(--ink)">' + (r.fav ? 'Favorit' : 'Merken') + '</span></button>';
}

function openForm(id) {
  var r = id ? byId(id) : null, d = dev();
  formPhoto = { data: null, remove: false };
  var cats = d.categories.map(function (c) {
    var sel = r ? r.cat === c.id : (ui.cat === c.id || (!ui.cat && c === d.categories[0]));
    return '<option value="' + esc(c.id) + '"' + (sel ? ' selected' : '') + '>' + esc(c.name) + '</option>';
  }).join('');
  var cur = r ? photoOf(r) : null;
  ui.view = { type: 'form', id: id };
  showOverlay(
    '<div class="sheet"><div class="bar"><button class="btn ghost" data-a="' + (r ? 'open' : 'close') + '" data-id="' + (r ? esc(r.id) : '') + '">← Abbrechen</button></div>' +
    '<form id="rf" class="form" autocomplete="off"><h2>' + (r ? 'Rezept bearbeiten' : 'Neues Rezept') + '</h2>' +
    '<label>Name des Rezepts<input name="title" required maxlength="120" value="' + esc(r ? r.title : '') + '" placeholder="z. B. Knusprige Hähnchenschenkel"></label>' +
    '<div class="photo-box"><div class="prev" id="prev">' + (r ? visual(r, true) : placeholder('#F3E7D6', 'Noch kein Foto', 'photo')) + '</div>' +
    '<span class="filebtn btn">Foto auswählen<input type="file" accept="image/*" id="photoIn"></span>' +
    '<button type="button" class="btn ghost" data-a="rmPhoto"' + (cur ? '' : ' hidden') + ' id="rmPhoto">Foto entfernen</button></div>' +
    '<label>Kategorie<select name="cat">' + cats + '</select></label>' +
    '<div class="two"><label>Zeit in Minuten<input name="time" type="number" min="0" inputmode="numeric" value="' + esc(r ? r.time : '') + '"></label>' +
    '<label>Temperatur<input name="temp" value="' + esc(r ? r.temp : '') + '" placeholder="z. B. 200 °C"></label></div>' +
    '<label>Portionen<input name="serv" type="number" min="1" inputmode="numeric" value="' + esc(r ? r.serv : '') + '"></label>' +
    '<label>Zutaten<small>Eine Zutat pro Zeile</small><textarea name="ing" placeholder="500 g Kartoffeln&#10;2 EL Öl&#10;Salz">' + esc(r ? (r.ing || []).join('\n') : '') + '</textarea></label>' +
    '<label>Zubereitung<small>Ein Schritt pro Zeile</small><textarea name="steps" placeholder="Kartoffeln schälen.&#10;Mit Öl mischen.&#10;Bei 200 °C garen.">' + esc(r ? (r.steps || []).join('\n') : '') + '</textarea></label>' +
    '<button class="btn primary big" type="submit">Speichern</button></form></div>');
}

function saveForm(form) {
  var fd = new FormData(form), id = ui.view && ui.view.id, r = id ? byId(id) : null;
  var lines = function (s) { return String(s || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); };
  var title = String(fd.get('title') || '').trim();
  if (!title) { toast('Bitte einen Namen eingeben.'); return; }
  var data = {
    title: title, cat: fd.get('cat'),
    fn: (dev().categories.find(function (c) { return c.id === fd.get('cat'); }) || {}).name || '',
    time: Number(fd.get('time')) || 0, temp: String(fd.get('temp') || '').trim(),
    serv: Number(fd.get('serv')) || 0, ing: lines(fd.get('ing')), steps: lines(fd.get('steps'))
  };
  if (r) Object.assign(r, data);
  else { r = Object.assign({ id: uid(), dev: state.sel, fav: false, img: null, emoji: '' }, data); state.recipes.unshift(r); }
  if (formPhoto.data) { photos[r.id] = formPhoto.data; dbPut(r.id, formPhoto.data); }
  else if (formPhoto.remove) { delete photos[r.id]; dbDel(r.id); r.img = null; }
  save(); render(); openDetail(r.id); toast('Gespeichert ✓');
}

/* ---------- Kochmodus ---------- */
function startCook(id) {
  var r = byId(id); if (!r) return;
  var steps = [];
  var setup = setupOf(r);
  if (setup.length) steps.push({ t: 'Ninja einstellen', list: setup });
  steps.push({ t: 'Zutaten bereitlegen', list: r.ing || [] });
  var first = steps.length;
  (r.steps || []).forEach(function (s, i) { steps.push({ t: 'Schritt ' + (i + 1) + ' von ' + (r.steps.length), text: s }); });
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
}
function stopCook() { cook = null; releaseWake(); }
function requestWake() {
  try { if ('wakeLock' in navigator) navigator.wakeLock.request('screen').then(function (l) { wake = l; }).catch(function () { }); } catch (e) { }
}
function releaseWake() { try { if (wake) wake.release(); } catch (e) { } wake = null; }
document.addEventListener('visibilitychange', function () { if (cook && document.visibilityState === 'visible') requestWake(); });

/* ---------- Bereich bearbeiten ---------- */
function openManage() {
  var d = dev(); ui.view = { type: 'manage' };
  showOverlay(
    '<div class="sheet"><div class="bar"><button class="btn ghost" data-a="saveManage">← Fertig</button></div>' +
    '<div class="form"><h2>Bereich bearbeiten</h2>' +
    '<label>Name des Bereichs (Tab)<input id="mName" value="' + esc(d.name) + '" maxlength="40"></label>' +
    '<div><strong>Kategorien</strong><small style="display:block;color:var(--muted);margin:2px 0 8px">Namen ändern oder Kategorie löschen</small>' +
    '<div style="display:grid;gap:8px">' + d.categories.map(function (c) {
      return '<div class="catrow" data-cid="' + esc(c.id) + '">' +
        '<input class="cname" value="' + esc(c.name) + '" maxlength="30" aria-label="Name"><button class="btn danger" data-a="delCat" data-id="' + esc(c.id) + '" aria-label="Kategorie löschen"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>';
    }).join('') + '</div><div class="row"><button class="btn" data-a="addCat">Kategorie hinzufügen</button></div></div>' +
    (state.devices.length > 1 ? '<button class="btn danger" data-a="delDevice">Diesen ganzen Bereich löschen</button>' : '') +
    '</div></div>');
}
function applyManage() {
  var d = dev(), n = $('#mName');
  if (n && n.value.trim()) d.name = n.value.trim();
  document.querySelectorAll('.catrow').forEach(function (row) {
    var c = d.categories.find(function (x) { return x.id === row.dataset.cid; });
    if (!c) return;
    c.emoji = c.emoji || '';
    c.name = row.querySelector('.cname').value.trim() || c.name;
  });
  save();
}

/* ---------- Einstellungen ---------- */
function openSettings() {
  ui.view = { type: 'settings' };
  showOverlay(
    '<div class="sheet"><div class="bar"><button class="btn ghost" data-a="close">← Zurück</button></div>' +
    '<div class="form"><h2>Einstellungen</h2>' +
    '<label>Name der App<input id="sName" value="' + esc(state.appName) + '" maxlength="30"></label>' +
    '<button class="btn primary" data-a="saveName">Namen speichern</button>' +
    '<h3>Sicherung</h3>' +
    '<p>Alle Rezepte (mit Fotos) als Datei speichern oder wiederherstellen. Bitte ab und zu eine Sicherung machen.</p>' +
    '<button class="btn" data-a="export">Sicherung herunterladen</button>' +
    '<span class="filebtn btn" style="text-align:center">Sicherung einspielen<input type="file" accept=".json,application/json" id="importIn"></span>' +
    '<h3>Bereich und Kategorien</h3>' +
    '<p>Jetziger Bereich: ' + esc(dev().name) + '</p>' +
    '<button class="btn" data-a="manage">Bereich und Kategorien bearbeiten</button>' +
    '<button class="btn" data-a="addDevice">Neuen Bereich anlegen</button>' +
    '<h3>Startrezepte</h3>' +
    '<button class="btn" data-a="restoreStart">Fehlende Startrezepte wieder hinzufügen</button>' +
    '<h3>Als App installieren</h3>' +
    '<p>Ein Knopf, fertig. Diesen Link kannst du auch per WhatsApp an Familie schicken:</p>' +
    '<p><strong style="word-break:break-all">' + esc(installUrl()) + '</strong></p>' +
    (installEvt ? '<button class="btn primary" data-a="install">App jetzt installieren</button>' : '<a class="btn primary" href="installieren.html">App installieren</a>') +
    (navigator.share ? '<button class="btn" data-a="shareInstall">Link an Familie schicken</button>' : '') +
    '<div class="note">Alle Zeiten und Temperaturen in den Rezepten sind Richtwerte.</div></div></div>');
}
function doExport() {
  var blob = new Blob([JSON.stringify({ app: 'rezepte', version: 1, exported: new Date().toISOString(), state: state, photos: photos })], { type: 'application/json' });
  var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = 'rezepte-sicherung-' + new Date().toISOString().slice(0, 10) + '.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  toast('Sicherung wurde heruntergeladen ✓');
}
function doImport(file) {
  file.text().then(function (t) {
    var j = JSON.parse(t);
    if (!j.state || !j.state.devices || !j.state.recipes) throw new Error('bad');
    if (!confirm('Alle jetzigen Rezepte werden durch die Sicherung ersetzt. Fortfahren?')) return;
    state = j.state; photos = j.photos || {}; save();
    return dbClear().then(function () { Object.keys(photos).forEach(function (k) { dbPut(k, photos[k]); }); closeOverlay(); ui.cat = 'all'; render(); toast('Sicherung eingespielt ✓'); });
  }).catch(function () { alert('Diese Datei konnte nicht gelesen werden. Ist es eine Rezepte-Sicherung?'); });
}

/* ---------- Klicks ---------- */
var actions = {
  tab: function (el) { state.sel = el.dataset.id; ui.cat = 'all'; save(); render(); },
  addDevice: function () {
    var d = { id: uid(), name: 'Neuer Bereich', categories: [{ id: uid(), name: 'Rezepte', emoji: '🍽️', color: PALETTE[0] }] };
    state.devices.push(d); state.sel = d.id; ui.cat = 'all'; save(); render(); openManage();
  },
  cat: function (el) { ui.cat = el.dataset.id; renderChips(); renderGrid(); },
  open: function (el) { if (el.dataset.id) openDetail(el.dataset.id); },
  close: closeOverlay,
  new: function () { openForm(null); },
  edit: function (el) { openForm(el.dataset.id); },
  fav: function (el, e) {
    e.stopPropagation();
    var r = byId(el.dataset.id); if (!r) return;
    r.fav = !r.fav; save(); renderChips(); renderGrid();
    var b = $('#detailFav'); if (b) b.outerHTML = favBtn(r);
  },
  del: function (el) {
    var r = byId(el.dataset.id);
    if (r && confirm('„' + r.title + '“ wirklich löschen? Das kann nicht rückgängig gemacht werden.')) {
      state.recipes = state.recipes.filter(function (x) { return x.id !== r.id; });
      delete photos[r.id]; dbDel(r.id); save(); closeOverlay(); render(); toast('Rezept gelöscht');
    }
  },
  rmPhoto: function () {
    formPhoto.data = null; formPhoto.remove = true;
    var r = ui.view.id ? byId(ui.view.id) : null;
    $('#prev').innerHTML = r ? placeholder(catOf(r).color, r.title.charAt(0).toUpperCase()) : placeholder('#F3E7D6', 'Noch kein Foto', 'photo');
    $('#rmPhoto').hidden = true;
  },
  cook: function (el) { startCook(el.dataset.id); },
  cookNext: function () { if (cook && cook.i < cook.steps.length - 1) { cook.i++; renderCook(); } },
  cookPrev: function () { if (cook && cook.i > 0) { cook.i--; renderCook(); } },
  endCook: function () { var id = cook && cook.id; stopCook(); if (id) openDetail(id); else closeOverlay(); },
  manage: openManage,
  saveManage: function () { applyManage(); closeOverlay(); render(); },
  addCat: function () {
    applyManage(); var d = dev();
    d.categories.push({ id: uid(), name: 'Neue Kategorie', emoji: '🍽️', color: PALETTE[d.categories.length % PALETTE.length] });
    save(); openManage();
  },
  delCat: function (el) {
    applyManage(); var d = dev();
    var c = d.categories.find(function (x) { return x.id === el.dataset.id; });
    if (d.categories.length < 2) { toast('Eine Kategorie muss bleiben.'); return; }
    if (c && confirm('Kategorie „' + c.name + '“ löschen? Die Rezepte bleiben erhalten, haben dann aber keine Kategorie.')) {
      d.categories = d.categories.filter(function (x) { return x.id !== c.id; });
      state.recipes.forEach(function (r) { if (r.dev === d.id && r.cat === c.id) r.cat = ''; });
      if (ui.cat === c.id) ui.cat = 'all';
      save(); openManage();
    }
  },
  delDevice: function () {
    var d = dev();
    if (confirm('Den ganzen Bereich „' + d.name + '“ mit allen Rezepten löschen? Das kann nicht rückgängig gemacht werden.')) {
      state.recipes.filter(function (r) { return r.dev === d.id; }).forEach(function (r) { delete photos[r.id]; dbDel(r.id); });
      state.recipes = state.recipes.filter(function (r) { return r.dev !== d.id; });
      state.devices = state.devices.filter(function (x) { return x.id !== d.id; });
      state.sel = state.devices[0].id; ui.cat = 'all'; save(); closeOverlay(); render(); toast('Bereich gelöscht');
    }
  },
  settings: openSettings,
  saveName: function () {
    var v = $('#sName').value.trim(); if (!v) return;
    state.appName = v; save(); render(); toast('Name gespeichert ✓');
  },
  export: doExport,
  restoreStart: function () {
    var have = {}; state.recipes.forEach(function (r) { have[r.id] = 1; });
    var fresh = buildDefaultState();
    if (!state.devices.some(function (d) { return d.id === 'ninja'; })) state.devices.unshift(fresh.devices[0]);
    var add = fresh.recipes.filter(function (r) { return !have[r.id]; });
    state.recipes = state.recipes.concat(add); save(); render();
    toast(add.length ? add.length + ' Rezepte hinzugefügt ✓' : 'Es fehlt nichts.');
  },
  install: function () { if (installEvt) { installEvt.prompt(); installEvt = null; } },
  shareInstall: function () {
    navigator.share({ title: 'Unsere Rezepte', text: 'Unsere Familien-Rezepte als App. Link öffnen und auf „App installieren“ tippen:', url: installUrl() }).catch(function () { });
  },
  hideBanner: function () { try { localStorage.setItem('rezepte_banner_aus', '1'); } catch (e) { } $('#instBanner').hidden = true; }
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
  if (e.key === 'Escape' && !$('#overlay').hidden) closeOverlay();
  if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('card')) openDetail(e.target.dataset.id);
});
document.addEventListener('submit', function (e) {
  if (e.target.id === 'rf') { e.preventDefault(); saveForm(e.target); }
});
document.addEventListener('change', function (e) {
  if (e.target.id === 'photoIn' && e.target.files[0]) {
    resizeImage(e.target.files[0], 1000).then(function (data) {
      formPhoto.data = data; formPhoto.remove = false;
      $('#prev').innerHTML = '<img src="' + data + '" alt="Vorschau">'; $('#rmPhoto').hidden = false;
    }).catch(function () { toast('Dieses Bild konnte nicht geladen werden.'); });
  }
  if (e.target.id === 'importIn' && e.target.files[0]) doImport(e.target.files[0]);
});
$('#q').addEventListener('input', function (e) { ui.q = e.target.value; renderGrid(); });
window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); installEvt = e; });
function installUrl() { return location.href.replace(/[#?].*$/, '').replace(/index\.html$/, '') .replace(/\/?$/, '/') + 'installieren.html'; }
// Hinweis „Als App installieren“: nur am Handy im Browser, nicht in der installierten App.
(function () {
  var standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  var mobile = /Android|iPhone|iPad|iPod/.test(navigator.userAgent);
  var off = false; try { off = localStorage.getItem('rezepte_banner_aus') === '1'; } catch (e) { }
  if (!standalone && mobile && !off) $('#instBanner').hidden = false;
})();

/* ---------- Start ---------- */
state = loadState();
(function () {
  var ninja = state.devices.find(function (d) { return d.id === 'ninja'; });
  // Umstellung auf die Ninja-Funktionen als Kategorien (einmalig pro Datenversion).
  // Mitgelieferte Rezepte werden durch die angepassten ersetzt, Favoriten bleiben.
  // Eigene Rezepte bleiben erhalten und bekommen eine passende Funktion.
  if (ninja && (state.ninjaVersion || 1) < NINJA_DATA_VERSION) {
    var favs = {};
    state.recipes.forEach(function (r) { if (r.fav) favs[r.id] = 1; });
    var mapCat = { heiss: 'heiss', grill: 'grill', backen: 'backen', kochen: 'saut', dampf: 'dampf', suess: 'backen', fr: 'backen', bs: 'heiss', wn: 'backen' };
    var own = state.recipes.filter(function (r) { return !r.start; });
    own.forEach(function (r) {
      if (r.dev !== 'ninja') return;
      if (!START_CATS.some(function (c) { return c.id === r.cat; })) r.cat = mapCat[r.cat] || 'heiss';
      r.fn = START_CATS.find(function (c) { return c.id === r.cat; }).name;
    });
    ninja.categories = START_CATS.map(function (c) { return Object.assign({}, c); });
    state.recipes = own.concat(START_RECIPES.map(function (r) { return Object.assign({}, r, { fav: !!favs[r.id] }); }));
    state.ninjaVersion = NINJA_DATA_VERSION;
    state.seenStart = START_RECIPES.map(function (r) { return r.id; });
    ui.cat = 'all';
  }
  // Neue Startrezepte aus späteren Updates ergänzen. Was du gelöscht hast, kommt nicht wieder.
  var seen = state.seenStart || [];
  var have = {}; state.recipes.forEach(function (r) { have[r.id] = 1; });
  if (ninja) START_RECIPES.forEach(function (r) { if (seen.indexOf(r.id) < 0 && !have[r.id]) state.recipes.push(Object.assign({}, r)); });
  state.seenStart = START_RECIPES.map(function (r) { return r.id; });
  // Mitgelieferte Rezepte bekommen immer ihr Foto.
  state.recipes.forEach(function (r) { if (r.start && PHOTO_IDS.indexOf(r.id) >= 0) r.img = 'img/' + r.id + '.jpg'; });
  save();
})();
render();
openDb().then(function (d) { db = d; return dbAll(); }).then(function (all) { photos = all; renderGrid(); });
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  // Wenn eine neue Version übernimmt, einmal neu laden, damit sie sofort sichtbar ist.
  var hadController = !!navigator.serviceWorker.controller, reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (hadController && !reloaded) { reloaded = true; location.reload(); }
  });
  navigator.serviceWorker.register('sw.js').then(function (reg) { reg.update(); }).catch(function () { });
}
