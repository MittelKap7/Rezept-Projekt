# Plan für Opus: Rezepte-App v2 (gemeinsame WebApp, neues Design)

## Ausgangslage
- Live: https://mittelkap7.github.io/Rezept-Projekt/ (GitHub Pages, Repo `MittelKap7/Rezept-Projekt`, öffentlich, Branch `main`).
- Aktuell reines HTML/CSS/JS ohne Build: `index.html`, `style.css`, `app.js`, `data.js` (39 eigene Startrezepte, `PHOTO_IDS`), `sw.js`, `manifest.webmanifest`, `icons/`, `img/` (Pexels-Fotos, Quellen in `img/QUELLEN.txt`).
- Daten liegen bisher nur im Browser (`localStorage` Schlüssel `rezepte_state_v1`, Fotos in IndexedDB `rezepte-fotos`). Export/Import als JSON existiert (`{app, version, state, photos}`).
- Git und gh sind auf dem PC installiert und angemeldet (Konto MittelKap7). Python und Node sind NICHT installiert. Lokaler Testserver: `.claude/launch.json` (PowerShell-Skript, Port 8123), das Skript liegt im Scratchpad und muss ggf. neu angelegt werden.

## Über den Nutzer
Anfänger, spricht Deutsch, will einfache Sprache. Fragen **eine nach der anderen** stellen, lieber mehr Fragen als zu wenige. Zwischenstände mit Screenshots zeigen. Vor Downloads erst fragen. Das Geschenk (Weihnachten, für die Mutter) soll fertig und besonders wirken. Das Buch „Ninja Combi 12-in-1 Multikocher" von Elin Leckerschmaus wird **nicht** kopiert, alle Rezepte sind eigene Texte. Keine Passwörter oder Schlüssel im Chat oder im Repo (der öffentliche Supabase-anon-Key ist okay, Service-Keys nie).

## Entscheidungen des Nutzers
1. **Funktion:** „Gemeinsame Rezepte für alle": Handy, PC, Mutter, Basti, Familie sehen dieselben Rezepte. Alle Angemeldeten dürfen Rezepte hinzufügen. Nur 1 bis 3 vertraute Personen (Nutzer, Basti, ggf. Mutter) dürfen bearbeiten und löschen. Später eventuell Play Store.
2. **Farben:** bleiben wie jetzt (warm: Creme `#FBF5EC`, Terrakotta `#C8553D`, Senf `#E9A23B`, Dunkelbraun `#3A2A22`).
3. **Formen:** Größtenteils wie jetzt (abgerundete Karten und Knöpfe), aber **mehr 3D-Effekt durch harte, kurze, kleine Schatten** (Offset-Schatten ohne Weichzeichner, z. B. `box-shadow: 3px 3px 0 #3A2A22` mit 2 px Rahmen in Dunkelbraun; Knopf wird beim Drücken um 2 px nach unten versetzt).
4. **KI-Look entfernen:** keine Farbverläufe, keine weichen großen Schatten, keine Emoji-Platzhalter als Hauptoptik, kein Glas/Glanz, keine generischen Kartenmuster. Stattdessen: klare Typografie, viel Weißraum, Fotos als Hauptsache, ehrliche einfache Beschriftungen.
5. **So simpel wie möglich:** wenige Elemente pro Seite, große Schrift (mind. 18 px), große Knöpfe, alles auf Deutsch.

## Zu klären (Nutzer fragen, eine Frage pro Nachricht)
- Backend-Wahl bestätigen: Empfehlung **Supabase** (Postgres, Anmeldung, Foto-Speicher, Zugriffsregeln, kostenlos). Alternative Firebase.
- Anmeldung: E-Mail mit Link (ohne Passwort) oder E-Mail und Passwort? (Für die Mutter am einfachsten: Magic Link oder Einladungscode.)
- Wer bekommt welche Rolle (Namen/E-Mails erfragen, nicht ins Repo schreiben)?
- Schrift: eine Serifenschrift für Überschriften (Kochbuch-Gefühl) und eine klare Schrift für Text? Schriften lokal einbinden (keine Google-Fonts-Abfrage).
- Soll die Seite weiter ohne Build laufen (reines JS, Supabase per Skript-Datei) oder ein Framework bekommen? Empfehlung: **ohne Build bleiben**, nur in Module aufteilen (ES-Module), weil der Nutzer Anfänger ist und GitHub Pages direkt ausliefert.

## Arbeitspakete (in dieser Reihenfolge)
1. **Design-Umbau** (ohne Backend, sofort sichtbar)
   - `style.css` neu: Design-Variablen (Farben, Rahmen 2 px, Offset-Schatten klein und hart, Radius 14 px), Karten, Knöpfe (gedrückt-Effekt), Chips, Formulare, Kochmodus.
   - Verläufe, weiche Schatten und Emoji-Platzhalter entfernen. Platzhalter ohne Foto: einfarbige Fläche mit Titelanfangsbuchstaben oder eine schlichte Linien-Illustration, keine Emojis.
   - Kopfbereich schlanker, Tabs und Kategorien klarer, weniger Menüs. Rezeptseite aufgeräumt (Foto, Zutaten, Schritte, ein großer Knopf „Kochen").
   - Screenshots Handy und PC dem Nutzer zeigen, Feedback einarbeiten.
2. **Datenmodell und Backend (Supabase)**
   - Tabellen: `devices`, `categories`, `recipes` (Felder wie heute: Titel, Kategorie, Funktion, Zeit, Temperatur, Portionen, Zutaten, Schritte, Foto-URL, Favorit pro Nutzer, Ersteller), `profiles` mit Rolle (`member`, `editor`).
   - Row Level Security: Lesen für Angemeldete; Einfügen für alle Rollen; Ändern und Löschen nur `editor`; eigene Rezepte darf der Ersteller ändern (Entscheidung mit Nutzer bestätigen). Favoriten pro Nutzer in eigener Tabelle `favorites`.
   - Storage-Bucket `photos` (Bild vor dem Hochladen auf max. 1000 px verkleinern).
   - SQL-Skript im Repo unter `supabase/schema.sql`, Seed der 39 Startrezepte aus `data.js` (`supabase/seed.sql`, per Skript erzeugen).
   - Nutzer legt Supabase-Konto/Projekt selbst an (Schritt für Schritt anleiten, kein Passwort im Chat). Nur URL und anon-Key kommen in `config.js`.
3. **Anmeldung und Rollen:** einfache Anmeldeseite, Einladung für Familie, Rollenverwaltung nur für den Besitzer.
4. **App-Logik umbauen:** Lesen und Schreiben über Supabase, Live-Aktualisierung optional. Offline: zuletzt geladene Rezepte aus Cache anzeigen (Service Worker), Schreiben nur online (Hinweis anzeigen). Alten lokalen Stand (localStorage/IndexedDB) einmalig zum Hochladen anbieten.
5. **Sicherung:** JSON-Export/Import behalten (Export aus der Datenbank, Import nur für Editoren).
6. **PWA prüfen:** Installierbar auf Android und iOS, Icons, Offline-Start, Versionsnummer im Service Worker erhöhen bei jedem Update.
7. **Tests:** Handy-Größe und PC, Rollen testen (Mitglied darf nicht löschen), leere Zustände, langsame Verbindung. Screenshots zeigen.
8. **Veröffentlichen:** `git commit` und `git push` nach `main`, GitHub Pages baut automatisch (1 bis 2 Minuten). README und diesen Plan aktualisieren.

## Später (noch nicht bauen)
Druck-PDF im A5-Buchformat mit Deckblatt und Inhaltsverzeichnis, Einkaufsliste, Portionen umrechnen, Play Store (z. B. über Trusted Web Activity).

## Fertig, wenn
- Mutter und Basti auf ihren Geräten dieselben Rezepte sehen und Mitglieder Rezepte hinzufügen können, aber nicht löschen.
- Das neue Design (harte kleine Schatten, ohne Verläufe und Emoji-Optik) auf Handy und PC geprüft und vom Nutzer abgenommen ist.
- Live-Seite aktualisiert ist und die Installation am Handy funktioniert.
