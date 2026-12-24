# Nadya & Mark: Super Adventure

A NES-style 2D platformer for two kids (Nadya and Mark), built with **Phaser 3.90**.
Runs entirely in the browser from a single folder — no build step and no internet connection required.

## Run

Open `index.html` in any modern browser (double-click it or serve the folder with any static server).
The game is fully offline: Phaser and the Press Start 2P font are bundled in `vendor/` and `fonts/`.

## Modes

- **1 PLAYER** — Nadya, with the hunger mechanic.
- **1P NO HUNGER** — relaxed mode without hunger.
- **2 PLAYERS** — local co-op, Nadya + Mark.
- **2P NO HUNGER** — local co-op without hunger.

## Controls

Keyboard (Player 1 — Nadya):

| Action | Key |
|---|---|
| Move | `A` / `D` |
| Jump / double jump | `Space` |
| Shoot (after a fire flower) | `W` |
| Place block | `E` |
| Break block | `Q` |

Keyboard (Player 2 — Mark):

| Action | Key |
|---|---|
| Move | `←` / `→` |
| Jump | `Num 0` or `Enter` |
| Shoot | `↑` |
| Place block | `Num 1` |
| Break block | `Num 3` |

Touch devices (tablets/phones) get on-screen buttons for Player 1: `LEFT`, `RIGHT`,
`JUMP`, `FIRE`, `BLOCK`, `BREAK`. On the menu, tap a mode to start; on the game-over
screen tap the restart/menu prompts. Add `?touch=1` to the URL to show touch controls on a
desktop browser for testing.

## Features

- Four hand-designed 210×14-tile levels (1-1 … 1-4) with Goombas, Koopas, Piranha Plants,
  Invaders, a boss, hidden blocks, power-ups (fire flower, low gravity), coins and a
  flag/castle finish. Finishing a level moves to the next one and keeps score/coins; clearing
  level 4 shows "ALL LEVELS COMPLETE!".
- Geometry Dash-style checkpoints: green diamond markers on each level; passing one activates it,
  and dying (or both players dying in 2P) respawns from the last checkpoint with invincibility
  time instead of ending the run. Score/coins are kept.
- Two playable characters (Nadya, Mark), 1P/2P modes, hunger mechanic with on/off variants.
- Block building and breaking, player shooting, day/night menu cycle, death glitch effect.
- Persistent best score in `localStorage` (shown on the menu and game-over screen).
- All sprites are generated at runtime — there are no image assets.

## Project layout

```
index.html                 entry point + touch controls overlay
css/style.css              layout, pixel rendering, touch button styles
vendor/                    phaser.min.js + license
fonts/                     Press Start 2P TTF + OFL license
js/constants.js            tuning constants, colours, tiles
js/systems/                SpriteGenerator, LevelData, InputManager, TouchControls,
                           CameraManager, Storage
js/entities/               Player, enemies, projectiles, pickups, flag, boss
js/scenes/                 Boot, Menu, Game, HUD, GameOver
```

## Credits

- [Phaser](https://phaser.io/) 3.90.0 — MIT license (`vendor/PHASER-LICENSE.txt`).
- [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) — SIL Open Font License
  (`fonts/OFL.txt`).
