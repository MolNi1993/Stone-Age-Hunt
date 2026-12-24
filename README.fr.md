<p align="center">
  <img src="docs/icon.png" width="112" alt="Icône de Stone Age Hunt">
</p>

<h1 align="center">Stone Age Hunt</h1>

<p align="center">
  <b>Un jeu de chasse réaliste à l’âge de glace, directement dans le navigateur</b><br>
  Arc, lance et torche · Six chasses · Nage et plongée · Huit langues
</p>

<p align="center">
  <a href="LICENSE"><img alt="Licence : Apache-2.0" src="https://img.shields.io/badge/License-Apache--2.0-blue"></a>
  <img alt="Fonctionne avec WebGL 2" src="https://img.shields.io/badge/Browser-WebGL%202-orange">
  <a href="../../releases/latest"><img alt="Version 3.0" src="https://img.shields.io/badge/Version-3.0-success"></a>
  <img alt="Internet sert uniquement à charger le jeu" src="https://img.shields.io/badge/Internet-only%20to%20load%20the%20game-lightgrey">
</p>

<p align="center">
  <a href="README.md">English</a> ·
  <b>Français</b> ·
  <a href="README.de.md">Deutsch</a> ·
  <a href="README.ru.md">Русский</a> ·
  <a href="README.zh.md">中文</a> ·
  <a href="README.hi.md">हिन्दी</a>
</p>

---

Il y a quinze mille ans. Une vallée, un arc, un hiver. Vous traquez rennes, cerfs géants, bisons des steppes, loups, un lion des cavernes et des mammouths dans une vallée alpine, vous lisez les traces et le vent, et vous rapportez viande, peaux et os au camp.

**Jouer dans le navigateur :** le lien vers le jeu en ligne se trouve sur la [page Deployments](../../deployments/github-pages).

**Téléchargement :** le jeu est le fichier « Source code (zip) » sur la [page Releases](../../releases/latest). Nécessite un navigateur récent avec WebGL 2, une souris et un clavier.

<p align="center">
  <img src="docs/screenshots/01-menu.jpg" width="49%" alt="Menu principal avec le camp au crépuscule">
  <img src="docs/screenshots/02-hunt.jpg" width="49%" alt="Viser un renne à l’arc dans les hautes herbes">
  <img src="docs/screenshots/03-giant-deer.jpg" width="49%" alt="Bander l’arc face à un cerf géant dans la lumière du soir">
  <img src="docs/screenshots/04-reindeer.jpg" width="49%" alt="Une harde de rennes en fuite">
  <img src="docs/screenshots/05-mammoth.jpg" width="49%" alt="Un mammouth sur la crête">
  <img src="docs/screenshots/06-spear-fishing.jpg" width="49%" alt="Pêche à la lance sous l’eau">
  <img src="docs/screenshots/07-trout.jpg" width="49%" alt="Un banc de truites">
  <img src="docs/screenshots/08-ptarmigans.jpg" width="49%" alt="Lagopèdes au bord du lac au coucher du soleil">
</p>

Les deux premières images montrent le jeu avec son interface, les autres sont des scènes filmées sans elle. Tout est calculé par le moteur du jeu.

## Contenu du jeu

- **Six chasses et une chasse libre**, des rennes dans la brume du matin au lion des cavernes dans la tempête de neige
- **Impacts réalistes :** flèches et lances pénètrent et restent plantées, les animaux s’effondrent, glissent et roulent selon une physique du corps
- **Des sens qui comptent :** les animaux vous voient, vous entendent et vous sentent ; attention au vent, aux herbes et à votre propre bruit
- **Petite faune :** lièvres, lagopèdes, lemmings, canards, grues, corbeaux, un aigle, truites, saumons et brochets
- **Nage et plongée** dans le lac et les bassins profonds de la rivière, avec pêche à la lance et réserve d’air limitée
- **Atelier :** échangez viande, peaux et os contre un meilleur équipement
- **Huit langues dans le jeu :** allemand, anglais, français, italien, suédois, chinois (simplifié), hindi et japonais

## Commandes

| Touche | Action |
|---|---|
| <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> | Se déplacer |
| <kbd>Maj</kbd> | Courir, ou retenir son souffle en visant |
| <kbd>C</kbd> | S’accroupir et se relever |
| <kbd>Espace</kbd> | Sauter |
| <kbd>C</kbd> / <kbd>Espace</kbd> dans l’eau | Plonger et remonter. Nager en regardant vers le bas fait aussi plonger. |
| <kbd>Q</kbd> maintenu | Instinct : voir les pistes et les animaux |
| <kbd>E</kbd> maintenu | Dépecer la proie |
| <kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> | Arc, lance, torche. La molette marche aussi. |
| Clic gauche | Maintenir pour bander l’arc ou armer le bras, relâcher pour tirer ou lancer. Frappe avec la torche. |
| Clic droit | Frapper avec la lance. En visant : annuler. Sinon : regarder de plus près. |
| <kbd>M</kbd> | Couper ou remettre le son |
| <kbd>Échap</kbd> | Pause |

## Jouer sur votre propre ordinateur

- **Windows :** téléchargez le ZIP de la version, décompressez-le et double-cliquez sur `start-game.cmd`. Un petit serveur web démarre, accessible uniquement depuis votre ordinateur, et le navigateur ouvre le jeu.
- **Tout système avec Python :** lancez `python -m http.server 8000` dans le dossier du projet et ouvrez `http://localhost:8000`.
- Ouvrir directement `index.html` ne fonctionne pas, car les navigateurs bloquent les modules chargés depuis des fichiers.

Le jeu tourne au mieux dans Chrome ou Edge avec une carte graphique dédiée. S’il saccade, choisissez un niveau graphique plus bas dans les réglages. Le premier démarrage charge environ 30 Mo.

## L’héberger soi-même

Le dossier du projet est le site web terminé. Il n’y a aucune étape de compilation : n’importe quel hébergement statique convient, par exemple GitHub Pages (Settings → Pages → Deploy from a branch → `main`, dossier `/ (root)`).

## Confidentialité

Le jeu ne charge que ses propres fichiers et n’envoie rien nulle part. La progression et les réglages sont enregistrés dans votre navigateur.

## Crédits et licence

- Scans de sols, de roches et de plantes, photos de ciel : [Poly Haven](https://polyhaven.com), CC0
- Corps de base et peau des personnages et des mains : [MakeHuman](http://www.makehumancommunity.org), CC0, retravaillés pour le jeu
- Bibliothèque 3D : [three.js](https://threejs.org), licence MIT
- Animaux, vêtements, armes, camp, lettrage, musique et tous les sons ont été créés pour ce jeu.

Stone Age Hunt est publié sous [licence Apache 2.0](LICENSE). Les détails sur les éléments de tiers se trouvent dans [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
