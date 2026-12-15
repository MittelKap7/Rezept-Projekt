'use strict';
/* Kleine Verbindung zu Supabase, ohne Zusatz-Bibliothek.
   Anmeldung mit Name und Passwort: Aus dem Namen wird intern eine Kennung gemacht
   (z. B. "Oma Inge" -> u.oma.inge@...). Es wird nie eine E-Mail verschickt. */
var Cloud = (function () {
  var C = window.CONFIG || {}, on = !!(C.url && C.key);
  var base = on ? C.url.replace(/\/+$/, '') : '', SK = 'rezepte_sitzung', session = null, refreshing = null;
  try { session = JSON.parse(localStorage.getItem(SK)); } catch (e) { }

  function keep(s) {
    session = s || null;
    try { if (s) localStorage.setItem(SK, JSON.stringify(s)); else localStorage.removeItem(SK); } catch (e) { }
  }
  function withExp(s) {
    if (s && s.access_token && !s.expires_at) s.expires_at = Math.floor(Date.now() / 1000) + (s.expires_in || 3600);
    return s;
  }
  function fail(res) {
    return res.text().then(function (t) {
      var j = {}; try { j = JSON.parse(t); } catch (e) { }
      var err = new Error(j.msg || j.error_description || j.message || j.error || ('Fehler ' + res.status));
      err.status = res.status; err.code = j.code || j.error_code || '';
      throw err;
    });
  }
  function net(url, opt) {
    return fetch(url, opt).catch(function () { var e = new Error('Keine Internetverbindung'); e.offline = true; throw e; });
  }
  function authCall(path, body) {
    return net(base + '/auth/v1/' + path, {
      method: 'POST', headers: { apikey: C.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    }).then(function (r) { return r.ok ? r.json() : fail(r); });
  }
  // Gültigen Zugangsschlüssel holen, bei Bedarf erneuern.
  function token() {
    if (!session) return Promise.resolve(null);
    if (session.expires_at - 60 > Date.now() / 1000) return Promise.resolve(session.access_token);
    if (!refreshing) {
      refreshing = authCall('token?grant_type=refresh_token', { refresh_token: session.refresh_token }).then(function (s) {
        keep(withExp(s)); refreshing = null; return s.access_token;
      }, function (e) {
        refreshing = null;
        if (e.status >= 400 && e.status < 500) keep(null); // abgelaufen: neu anmelden
        throw e;
      });
    }
    return refreshing;
  }
  function rest(method, path, body, prefer) {
    return token().then(function (t) {
      var h = { apikey: C.key, Authorization: 'Bearer ' + (t || C.key), 'Content-Type': 'application/json' };
      if (prefer) h.Prefer = prefer;
      return net(base + '/rest/v1/' + path, { method: method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
    }).then(function (r) {
      if (!r.ok) return fail(r);
      return r.text().then(function (t) { return t ? JSON.parse(t) : null; });
    });
  }
  function slug(name) {
    return String(name || '').trim().toLowerCase()
      .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
      .replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '');
  }
  function emailOf(name) { return 'u.' + slug(name) + '@' + (C.domain || 'rezepte-familie.de'); }

  return {
    on: on,
    slug: slug,
    user: function () { return session && session.user || null; },
    signIn: function (name, pw) {
      return authCall('token?grant_type=password', { email: emailOf(name), password: pw }).then(function (s) { keep(withExp(s)); return s.user; });
    },
    signUp: function (name, pw) {
      return authCall('signup', { email: emailOf(name), password: pw, data: { username: slug(name), name: String(name).trim() } }).then(function (s) {
        if (!s || !s.access_token) { var e = new Error('confirm'); e.code = 'confirm'; throw e; }
        keep(withExp(s)); return s.user;
      });
    },
    signOut: function () {
      var t = session && session.access_token; keep(null);
      if (t) net(base + '/auth/v1/logout', { method: 'POST', headers: { apikey: C.key, Authorization: 'Bearer ' + t } }).catch(function () { });
    },
    setPassword: function (pw) {
      return token().then(function (t) {
        return net(base + '/auth/v1/user', {
          method: 'PUT', headers: { apikey: C.key, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw })
        });
      }).then(function (r) { return r.ok ? r.json() : fail(r); });
    },
    get: function (p) { return rest('GET', p); },
    post: function (p, b, prefer) { return rest('POST', p, b, prefer || 'return=representation'); },
    patch: function (p, b) { return rest('PATCH', p, b, 'return=representation'); },
    del: function (p) { return rest('DELETE', p, undefined, 'return=representation'); },
    rpc: function (fn, args) { return rest('POST', 'rpc/' + fn, args || {}); },
    upload: function (path, blob) {
      return token().then(function (t) {
        return net(base + '/storage/v1/object/photos/' + path, {
          method: 'POST', headers: { apikey: C.key, Authorization: 'Bearer ' + t, 'Content-Type': blob.type || 'image/jpeg' }, body: blob
        });
      }).then(function (r) { return r.ok ? base + '/storage/v1/object/public/photos/' + path : fail(r); });
    }
  };
})();
