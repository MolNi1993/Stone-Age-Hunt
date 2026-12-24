<p align="center">
  <img src="docs/icon.png" width="112" alt="App-Symbol von Stone Age Hunt">
</p>

<h1 align="center">Stone Age Hunt</h1>

<p align="center">
  <b>Ein realistisches Jagdspiel in der Eiszeit, direkt im Browser</b><br>
  Bogen, Speer und Fackel · Sechs Jagden · Schwimmen und Tauchen · Acht Sprachen
</p>

<p align="center">
  <a href="LICENSE"><img alt="Lizenz: Apache-2.0" src="https://img.shields.io/badge/License-Apache--2.0-blue"></a>
  <img alt="Läuft mit WebGL 2" src="https://img.shields.io/badge/Browser-WebGL%202-orange">
  <a href="../../releases/latest"><img alt="Version 3.0" src="https://img.shields.io/badge/Version-3.0-success"></a>
  <img alt="Internet nur zum Laden des Spiels" src="https://img.shields.io/badge/Internet-only%20to%20load%20the%20game-lightgrey">
</p>

<p align="center">
  <a href="README.md">English</a> ·
  <a href="README.fr.md">Français</a> ·
  <b>Deutsch</b> ·
  <a href="README.ru.md">Русский</a> ·
  <a href="README.zh.md">中文</a> ·
  <a href="README.hi.md">हिन्दी</a>
</p>

---

Vor fünfzehntausend Jahren. Ein Tal, ein Bogen, ein Winter. Du pirschst dich in einem Alpental an Rentiere, Riesenhirsche, Steppenwisente, Wölfe, einen Höhlenlöwen und Mammuts heran, liest Fährten und Wind und bringst Fleisch, Fell und Knochen ins Lager.

**Im Browser spielen:** Der Link zum laufenden Spiel steht auf der [Deployments-Seite](../../deployments/github-pages).

**Download:** Das Spiel ist die Datei „Source code (zip)“ auf der [Releases-Seite](../../releases/latest). Benötigt einen aktuellen Browser mit WebGL 2, Maus und Tastatur.

<p align="center">
  <img src="docs/screenshots/01-menu.jpg" width="49%" alt="Hauptmenü mit dem Lager in der Dämmerung">
  <img src="docs/screenshots/02-hunt.jpg" width="49%" alt="Mit dem Bogen im hohen Gras auf ein Rentier zielen">
  <img src="docs/screenshots/03-giant-deer.jpg" width="49%" alt="Den Bogen auf einen Riesenhirsch im Abendlicht spannen">
  <img src="docs/screenshots/04-reindeer.jpg" width="49%" alt="Eine Rentierherde auf der Flucht">
  <img src="docs/screenshots/05-mammoth.jpg" width="49%" alt="Ein Mammut auf der Anhöhe">
  <img src="docs/screenshots/06-spear-fishing.jpg" width="49%" alt="Speerfischen unter Wasser">
  <img src="docs/screenshots/07-trout.jpg" width="49%" alt="Ein Schwarm Forellen">
  <img src="docs/screenshots/08-ptarmigans.jpg" width="49%" alt="Schneehühner am See bei Sonnenuntergang">
</p>

Die ersten beiden Bilder zeigen das Spiel mit seiner Oberfläche, die anderen sind Szenen ohne sie. Alles wird von der Spiel-Engine berechnet.

## Das steckt im Spiel

- **Sechs Jagden und eine freie Jagd**, von Rentieren im Morgennebel bis zum Höhlenlöwen im Schneesturm
- **Realistisches Erlegen:** Pfeile und Speere dringen ein und bleiben stecken, Tiere brechen mit Körperphysik zusammen, rutschen und rollen
- **Sinne, die zählen:** Die Tiere sehen, hören und riechen dich. Achte auf Wind, Gras und deinen eigenen Lärm
- **Kleintiere:** Hasen, Schneehühner, Lemminge, Enten, Kraniche, Raben, ein Adler, Forellen, Lachse und Hechte
- **Schwimmen und Tauchen** im See und in den tiefen Flussbecken, mit Speerfischen und begrenzter Luft
- **Werkstatt:** Fleisch, Fell und Knochen gegen bessere Ausrüstung tauschen
- **Acht Sprachen im Spiel:** Deutsch, Englisch, Französisch, Italienisch, Schwedisch, Chinesisch (vereinfacht), Hindi und Japanisch

## Steuerung

| Taste | Wirkung |
|---|---|
| <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> | Laufen |
| <kbd>Umschalt</kbd> | Rennen, beim Zielen Atem anhalten |
| <kbd>C</kbd> | Ducken und wieder aufstehen |
| <kbd>Leertaste</kbd> | Springen |
| <kbd>C</kbd> / <kbd>Leertaste</kbd> im Wasser | Abtauchen und auftauchen. Nach unten schauen und schwimmen taucht auch. |
| <kbd>Q</kbd> halten | Instinkt: Fährten und Tiere sehen |
| <kbd>E</kbd> halten | Beute zerlegen |
| <kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> | Bogen, Speer, Fackel. Das Mausrad geht auch. |
| Linke Maustaste | Halten spannt oder holt aus, loslassen schießt oder wirft. Mit der Fackel schlagen. |
| Rechte Maustaste | Speer zustoßen. Beim Zielen: abbrechen. Sonst genauer hinsehen. |
| <kbd>M</kbd> | Ton aus und an |
| <kbd>Esc</kbd> | Pause |

## Auf dem eigenen Rechner spielen

- **Windows:** ZIP aus dem Release laden, entpacken und `start-game.cmd` doppelklicken. Es startet ein kleiner Webserver, den nur dein eigener Rechner erreicht, und der Browser öffnet das Spiel.
- **Jedes System mit Python:** im Projektordner `python -m http.server 8000` ausführen und `http://localhost:8000` öffnen.
- Die `index.html` direkt zu öffnen klappt nicht, weil Browser Module aus Dateien blockieren.

Am besten läuft das Spiel in Chrome oder Edge mit einer eigenen Grafikkarte. Ruckelt es, wähle in den Einstellungen eine niedrigere Grafikstufe. Beim ersten Start werden rund 30 MB geladen.

## Selbst veröffentlichen

Der Projektordner ist die fertige Website. Es gibt keinen Bauschritt: Jeder einfache Webspeicher genügt, zum Beispiel GitHub Pages (Settings → Pages → Deploy from a branch → `main`, Ordner `/ (root)`).

## Datenschutz

Das Spiel lädt nur seine eigenen Dateien und sendet nichts. Fortschritt und Einstellungen liegen in deinem Browser.

## Herkunft und Lizenz

- Boden-, Fels- und Pflanzenscans sowie Himmelsaufnahmen: [Poly Haven](https://polyhaven.com), CC0
- Körperform und Haut der Menschen und Hände: [MakeHuman](http://www.makehumancommunity.org), CC0, für das Spiel umgebaut
- 3D-Bibliothek: [three.js](https://threejs.org), MIT-Lizenz
- Tiere, Kleidung, Waffen, Lager, Schrift, Musik und alle Geräusche sind für dieses Spiel entstanden.

Stone Age Hunt steht unter der [Apache-Lizenz 2.0](LICENSE). Einzelheiten zu fremdem Material stehen in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
