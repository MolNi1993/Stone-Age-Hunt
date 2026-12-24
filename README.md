<p align="center">
  <img src="docs/icon.png" width="112" alt="Stone Age Hunt app icon">
</p>

<h1 align="center">Stone Age Hunt</h1>

<p align="center">
  <b>A realistic Ice Age hunting game that runs right in your browser</b><br>
  Bow, spear and torch · Six hunts · Swimming and diving · Eight languages
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: Apache-2.0" src="https://img.shields.io/badge/License-Apache--2.0-blue"></a>
  <img alt="Runs with WebGL 2" src="https://img.shields.io/badge/Browser-WebGL%202-orange">
  <a href="../../releases/latest"><img alt="Version 3.0" src="https://img.shields.io/badge/Version-3.0-success"></a>
  <img alt="Internet is only used to load the game" src="https://img.shields.io/badge/Internet-only%20to%20load%20the%20game-lightgrey">
</p>

<p align="center">
  <b>English</b> ·
  <a href="README.fr.md">Français</a> ·
  <a href="README.de.md">Deutsch</a> ·
  <a href="README.ru.md">Русский</a> ·
  <a href="README.zh.md">中文</a> ·
  <a href="README.hi.md">हिन्दी</a>
</p>

---

Fifteen thousand years ago. One valley, one bow, one winter. You stalk reindeer, giant deer, steppe bison, wolves, a cave lion and mammoths through an Alpine valley, read tracks and wind, and bring meat, hide and bone back to camp.

**Play in the browser:** the link to the live game is on the [Deployments page](../../deployments/github-pages).

**Download:** the game is the file “Source code (zip)” on the [Releases page](../../releases/latest). Requires a current browser with WebGL 2, a mouse and a keyboard.

<p align="center">
  <img src="docs/screenshots/01-menu.jpg" width="49%" alt="Main menu with the camp at dusk">
  <img src="docs/screenshots/02-hunt.jpg" width="49%" alt="Aiming the bow at a reindeer in tall grass">
  <img src="docs/screenshots/03-giant-deer.jpg" width="49%" alt="Drawing the bow on a giant deer in the evening light">
  <img src="docs/screenshots/04-reindeer.jpg" width="49%" alt="A reindeer herd on the run">
  <img src="docs/screenshots/05-mammoth.jpg" width="49%" alt="A mammoth on the ridge">
  <img src="docs/screenshots/06-spear-fishing.jpg" width="49%" alt="Spear fishing under water">
  <img src="docs/screenshots/07-trout.jpg" width="49%" alt="A school of trout">
  <img src="docs/screenshots/08-ptarmigans.jpg" width="49%" alt="Ptarmigans by the lake at sunset">
</p>

The first two pictures show the game with its interface, the others are scenes filmed without it. Everything is rendered by the game engine.

## What is in the game

- **Six hunts and a free hunt**, from reindeer in the morning mist to the cave lion in a snowstorm
- **Realistic kills:** arrows and spears penetrate and stay in the wound, animals collapse, slide and roll with body physics
- **Senses that matter:** animals see, hear and smell you, so mind the wind, the grass and your own noise
- **Small wildlife:** hares, ptarmigans, lemmings, ducks, cranes, ravens, an eagle, trout, salmon and pike
- **Swimming and diving** in the lake and the deep river pools, with spear fishing and limited air
- **Workshop:** trade meat, hide and bone for better gear
- **Eight languages in the game:** German, English, French, Italian, Swedish, Chinese (simplified), Hindi and Japanese

## Controls

| Key | Action |
|---|---|
| <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> | Move |
| <kbd>Shift</kbd> | Run, or hold your breath while aiming |
| <kbd>C</kbd> | Crouch and stand up again |
| <kbd>Space</kbd> | Jump |
| <kbd>C</kbd> / <kbd>Space</kbd> in water | Dive and surface. Looking down while you swim dives too. |
| Hold <kbd>Q</kbd> | Instinct: see tracks and animals |
| Hold <kbd>E</kbd> | Butcher your kill |
| <kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> | Bow, spear, torch. The mouse wheel works too. |
| Left mouse button | Hold to draw or wind up, release to shoot or throw. Swings the torch. |
| Right mouse button | Thrust the spear. While aiming: cancel. Otherwise: look closer. |
| <kbd>M</kbd> | Sound off and on |
| <kbd>Esc</kbd> | Pause |

## Run it on your own computer

- **Windows:** download the ZIP from the release, unpack it and double-click `start-game.cmd`. A small web server starts that only your own computer can reach, and the browser opens the game.
- **Any system with Python:** run `python -m http.server 8000` in the project folder and open `http://localhost:8000`.
- Opening `index.html` directly does not work, because browsers block modules loaded from files.

The game runs best in Chrome or Edge with a dedicated graphics card. If it stutters, choose a lower graphics level in the settings. The first start loads about 30 MB.

## Host it yourself

The project folder is the finished website. There is no build step: any static web host will do, for example GitHub Pages (Settings → Pages → Deploy from a branch → `main`, folder `/ (root)`).

## Privacy

The game loads only its own files and sends nothing anywhere. Progress and settings are stored in your browser.

## Credits and license

- Ground, rock and plant scans and sky photographs: [Poly Haven](https://polyhaven.com), CC0
- Base bodies and skin of people and hands: [MakeHuman](http://www.makehumancommunity.org), CC0, reworked for the game
- 3D library: [three.js](https://threejs.org), MIT License
- Animals, clothing, weapons, camp, lettering, music and all sounds were made for this game.

Stone Age Hunt is released under the [Apache License 2.0](LICENSE). Details on third-party material are in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
