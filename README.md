# Portfolio Silvio Spahr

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
| `data/stations.json` | Stellen, Ausbildungen und Zertifikate für den Überblick |
| `js/processes.js` | Beispielabläufe und Durchlauf-Generator |
| `js/process-view.js` | SVG-Renderer für den Ablaufplan (horizontal ab 900 px, sonst vertikal) |
| `js/player.js` | Steuerung für die Ablauf-Animation |
| `js/stations.js`, `js/overview.js` | Filter und Berechnung der Dauer pro Kenntnis |
| `js/skills-chart.js` | Balken der Kenntnisse mit Chart.js |
| `js/timeline.js` | Zeitachse der Stationen mit D3 |
| `js/contact.js`, `js/validation.js` | Kontaktformular mit `mailto:`-Ausgabe |
| `vendor/` | Chart.js und D3, unverändert aus den npm-Paketen |
| `tests/unit/` | Unit-Tests mit `node --test` |

## Daten pflegen

Werdegang (`index.html`) und interaktiver Überblick (`data/stations.json`) werden separat gepflegt. Datumsangaben haben das Format `"YYYY-MM"` oder `"YYYY"` (zählt als Jahresmitte); `"end": null` steht für «bis heute».

## Bibliotheken

| Datei | Version | Lizenz |
|---|---|---|
| `vendor/chart.umd.min.js` | Chart.js 4.6.3 | MIT |
| `vendor/d3.min.js` | D3 7.9.2 | ISC |

Die Content Security Policy in `index.html` erlaubt nur eigene Quellen (`default-src 'self'`), ein CDN würde blockiert. Für ein Update die Datei aus `dist/` des npm-Pakets ersetzen und die Version hier anpassen.

## Offene Punkte vor Livegang

- `og:url`, `og:image` und `canonical` in `index.html` ergänzen, sobald die Domain steht.

## Schriften

Gabarito und Onest liegen lokal unter `fonts/` und stehen unter der SIL Open Font License.
