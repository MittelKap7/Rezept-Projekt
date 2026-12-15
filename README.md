# Rezepte – Kochbuch-App

Eine einfache Rezept-App für die Familie, mit Rezepten für den Ninja Combi 12-in-1 (SFP700EU), den Ninja SLUSHi (FS301EU) und allgemeine Rezepte.
Reines HTML, CSS und JavaScript, kein Build-Schritt nötig. Live: https://mittelkap7.github.io/Rezept-Projekt/

## Aufbau
- Tabs oben: **Allgemein** (alle Rezepte, sortiert nach Fleisch, Gemüse, Kuchen …) und je eine **Geräte-Art** (Combi-Geräte, Slush-Eis …). Unter einer Geräte-Art stehen Marke und Modell, darunter nur dessen Programme.
- **+ Geräte**: Jeder wählt selbst, welche Geräte er hat (wie Rollen). Fehlende Geräte kann man eintragen.
- **Benutzer**: Jeder erstellt sich einen Benutzer mit Namen. Favoriten, Geräte-Auswahl und App-Name sind pro Benutzer, Rezepte für alle.
- **Teilen** (oben): schickt den Link zur Installations-Seite `installieren.html`.

## Dateien
| Datei | Inhalt |
|---|---|
| `index.html` | Grundgerüst der Seite |
| `installieren.html` | Einfache Seite mit Knopf „App installieren“ zum Verschicken |
| `style.css` | Aussehen: warme Farben, große Schrift, Rahmen mit kleinen harten Schatten |
| `app.js` | Funktionen: Tabs, Geräte, Benutzer, Suche, Rezepte, Kochmodus, Sicherung |
| `data.js` | Mitgelieferte Rezepte (eigene Texte), Geräte-Arten, Geräte und Kategorien |
| `config.js`, `cloud.js`, `supabase/schema.sql` | Vorbereitet für eine gemeinsame Datenbank (Supabase). Solange `config.js` leer ist, ist das aus. |
| `sw.js`, `manifest.webmanifest`, `icons/`, `img/` | App-Funktion, Offline-Betrieb, Fotos (Quellen in `img/QUELLEN.txt`) |

## Wichtig
- Ohne Datenbank liegen alle Daten im Browser des jeweiligen Geräts. Benutzer und Rezepte werden nicht zwischen Handy und PC geteilt.
- Gemeinsame Rezepte für alle Geräte und Anmeldung mit Name/Passwort (oder E-Mail): Supabase-Projekt anlegen, `supabase/schema.sql` im SQL Editor ausführen, „Confirm email“ ausschalten, URL und publishable Key in `config.js` eintragen.
- Mit „Menü“ → „Sicherung herunterladen“ lassen sich alle Rezepte als JSON-Datei sichern.
- Alle Zeiten und Temperaturen sind Richtwerte.
- Die Startrezepte sind eigene Texte und stammen nicht aus dem Buch „Ninja Combi 12-in-1 Multikocher“.

## Geplant
Gemeinsame Datenbank (Supabase), Druck-PDF im A5-Format, Einkaufsliste, Portionen umrechnen.
