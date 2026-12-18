# Portfolio Silvio Spahr

Live: <https://sadiomane77.github.io/EWEB/>

Statische Seite mit HTML, CSS und JavaScript-Modulen, ohne Build-Schritt. Chart.js und D3 liegen lokal im Repo.

```shell
npm start   # http://localhost:8081, braucht Python 3
npm test    # Unit-Tests, braucht Node 22
```

## Gestaltung

Die Formen sind an BPMN angelehnt (Kreis, Kasten, Raute und Bahnen) – bewusst flach gehalten ohne Verläufe oder Schatten. Im hellen Design sind Gelb, Blau und Koralle Flächen, im dunklen Akzentfarben für Schrift und Linien (`css/base.css`).

## Aufbau

| Pfad | Inhalt |
|---|---|
| `index.html` | Struktur und Inhalte |
| `404.html` | Fehlerseite, `<base>` zeigt auf den Projektpfad `/EWEB/` |
| `css/` | `base.css` (Farben, Typografie), `layout.css`, `components.css` und eine Datei pro Sektion |
| `data/stations.json` | Stellen, Ausbildungen und Zertifikate für den Überblick |
| `js/processes.js` | Beispielabläufe und Durchlauf-Generator |
| `js/process-view.js` | SVG-Renderer für den Ablaufplan (horizontal ab 1100 px, sonst vertikal) |
| `js/player.js` | Steuerung für die Ablauf-Animation |
| `js/stations.js`, `js/overview.js` | Filter und Berechnung der Dauer pro Kenntnis |
| `js/skills-chart.js` | Balken der Kenntnisse mit Chart.js |
| `js/timeline.js` | Zeitachse der Stationen mit D3 |
| `js/github-api.js` | Abfragen an die GitHub API mit Cache und Seitenzahlen |
| `js/project.js` | Abschnitt «Diese Seite als Projekt» mit Sprachen und Commits |
| `js/contact.js`, `js/validation.js` | Kontaktformular mit `mailto:`-Ausgabe |
| `js/theme.js`, `js/navigation.js` | Helles und dunkles Design, Markierung der aktuellen Sektion |
| `js/dom.js`, `js/format.js` | Helfer für DOM-Elemente, Datum und Dauer |
| `vendor/` | Chart.js und D3, unverändert aus den npm-Paketen |
| `tests/unit/` | Unit-Tests mit `node --test` |

## Daten pflegen

Werdegang (`index.html`) und interaktiver Überblick (`data/stations.json`) werden separat gepflegt. Datumsangaben haben das Format `"YYYY-MM"` oder `"YYYY"` (zählt als Jahresmitte); `"end": null` steht für «bis heute».

## GitHub API

Der Abschnitt «Diese Seite als Projekt» kombiniert zwei Endpunkte der GitHub REST API: `/languages` für die Anteile der Sprachen und `/commits` für Anzahl und Verlauf.

- **Blättern:** fünf Commits pro Seite, die letzte Seite steht im `Link`-Header der Antwort.
- **Cache:** Antworten bleiben zehn Minuten im `sessionStorage`. Ohne Anmeldung erlaubt GitHub 60 Anfragen pro Stunde und IP-Adresse.
- **Fehler:** Antwortet GitHub nicht, erscheinen ältere Daten aus dem Cache oder ein Hinweis. Der Rest der Seite läuft weiter.
- **Kein Token:** Auf einer statischen Seite wäre ein Token für alle sichtbar. Die Daten sind öffentlich, darum reicht die Abfrage ohne Anmeldung.

## Bibliotheken

| Datei | Version | Lizenz |
|---|---|---|
| `vendor/chart.umd.min.js` | Chart.js 4.6.3 | MIT |
| `vendor/d3.min.js` | D3 7.9.2 | ISC |

Die Content Security Policy in `index.html` erlaubt nur eigene Quellen (`default-src 'self'`) und Abfragen an `https://api.github.com` (`connect-src`), ein CDN würde blockiert. Für ein Update die Datei aus `dist/` des npm-Pakets ersetzen und die Version hier anpassen.

## Veröffentlichung

GitHub Pages liefert den Branch `main` direkt aus dem Wurzelverzeichnis aus. Die Datei `.nojekyll` schaltet den Jekyll-Build ab, weil Jekyll den Ordner `vendor/` sonst weglässt. Bei einer anderen Adresse `canonical` und `og:url` in `index.html` sowie `<base>` in `404.html` anpassen.

## Schriften

Gabarito und Onest liegen lokal unter `fonts/` und stehen unter der SIL Open Font License.

## Einsatz von KI

Für dieses Projekt habe ich Claude von Anthropic als Hilfsmittel eingesetzt. Commits, an denen Claude mitgearbeitet hat, tragen den Vermerk `Co-Authored-By: Claude`. Das betrifft:

- SVG-Illustrationen für die sechs Arbeitsthemen
- interaktive Zeitachse und Kenntnis-Auswertung (Commit vom 7. November 2026)
- SVG-Renderer und Animation für die Ablaufdiagramme
- Dark Mode, Scroll-Navigation und 404-Seite
- Abschnitt «Diese Seite als Projekt» mit der GitHub API und den Tests dazu
- Korrekturen vor der Abgabe: schmale Navigation, Pfade der 404-Seite, Hinweis bei den Zertifikaten, Abstände im Ablaufplan, Veröffentlichung auf GitHub Pages und README

Auch die Prüfung vor der Abgabe anhand der Bewertungskriterien habe ich mit Claude gemacht.
