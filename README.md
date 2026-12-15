# Rezepte – Kochbuch-App

Eine einfache Rezept-App für den Ninja Combi 12-in-1 (SFP700EU) und weitere Geräte.
Reines HTML, CSS und JavaScript, kein Build-Schritt nötig.

## Öffnen
- Am PC: Doppelklick auf `index.html`.
- Als installierbare App (Handy): Die Seite muss über eine https-Adresse laufen (zum Beispiel Netlify). Dann im Browser „Zum Startbildschirm hinzufügen“ wählen.

## Dateien
| Datei | Inhalt |
|---|---|
| `index.html` | Grundgerüst der Seite |
| `style.css` | Aussehen: warme Farben, große Schrift, Rahmen mit kleinen harten Schatten |
| `app.js` | Funktionen: Tabs, Suche, Rezepte, Kochmodus, Sicherung |
| `data.js` | Die mitgelieferten Rezepte (eigene Texte), angepasst an den Ninja Combi SFP700EU: Kategorien = die 12 Gerätefunktionen, jedes Rezept mit Einstellung (SmartSwitch, Zubehör, Ebene, Wasser) |
| `sw.js`, `manifest.webmanifest`, `icons/` | App-Funktion und Offline-Betrieb |

## Wichtig
- Alle Daten liegen im Browser des jeweiligen Geräts. Handy und PC teilen sich die Rezepte nicht automatisch.
- Mit „Menü“ → „Sicherung herunterladen“ lassen sich alle Rezepte samt Fotos als JSON-Datei sichern und wieder einspielen.
- Alle Zeiten und Temperaturen sind Richtwerte.
- Die Startrezepte sind eigene Texte und stammen nicht aus dem Buch „Ninja Combi 12-in-1 Multikocher“.

## Geplant
Druck-PDF im A5-Format, Einkaufsliste, Portionen umrechnen, gemeinsamer Zugriff für mehrere Personen.
