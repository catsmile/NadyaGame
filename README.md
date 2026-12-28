# Nadya & Mark: Super Adventure

A NES-style 2D platformer for two kids (Nadya and Mark), built with **Phaser 3.90**.
Runs entirely in the browser from a single folder — no build step and no internet connection required.

## Run

Open `index.html` in any modern browser (double-click it or serve the folder with any static server).
Phaser and the Press Start 2P font are bundled in `vendor/` and `fonts/` — all offline modes work
without internet.

For **FEZ WORLD ONLINE** run the bundled zero-dependency server instead:

```
node server.js
```

Then open `http://localhost:8080/` (or `http://<your-LAN-IP>:8080/` for players on the same
network; deploy `server.js` to any Node host for internet play). The server serves the static
game files and provides `/signal/<room>` long-polling for WebRTC handshakes; gameplay traffic
flows peer-to-peer over a WebRTC DataChannel.

## Modes

The main menu runs the classic **2D platformer** (`GameScene`): 10 NES-style levels with
pipes (and pipe hiding), piranha plants, checkpoints, hunger, the boss and huge alien swarms.

- **1 PLAYER** — Nadya.
- **1P NO HUNGER / 2P NO HUNGER** — same 2D adventure without hunger.
- **2 PLAYERS** — local co-op, Nadya + Mark.
- **Secret FEZ WORLD** (press `F` twice on the menu; touch fallback: tap the title 5 times) —
  unlocks the FEZ-style 3D voxel engine: `SECRET: FEZ WORLD` (10 worlds 1-1 … 1-10, 1P),
  `SECRET: FEZ WORLD 2P` (local co-op) and `SECRET: FEZ WORLD ONLINE` (host a room; requires
  `node server.js`).

The FEZ engine renders 3D voxel rooms with an orthographic camera that you rotate 90° around
the vertical axis. Collision, cubes and doors use the 2D projection, so platforms at
different depths line up and support you when seen from the right side.

## Controls (FEZ engine)

| Action | Player 1 (Nadya) | Player 2 (Mark, local 2P) |
|---|---|---|
| Move | `A` / `D` (or arrows in 1P) | `←` / `→` |
| Jump | `Space` | `Enter` / `Num 0` |
| Climb ladder | `W` / `S` (or `↑`/`↓` in 1P) | `↑` / `↓` |
| Rotate world | `Q` / `E` (also `Z`/`C`, `[`/`]`, or on-screen buttons) | shared |

Touch devices get on-screen `LEFT`/`RIGHT`/`JUMP` plus `BLOCK`/`BREAK` to rotate, and the
clickable `< ROTATE [Q]` / `[E] ROTATE >` buttons. Rotation uses physical key codes, so it
works on non-Latin keyboard layouts. `Esc` returns to the menu.

## Features

- **Main FEZ adventure**: 10 voxel worlds (1-1 … 1-10) — Depth Hall, Stairwell, Corner
  Tower, Ladder Shaft, Ladder Labyrinth, Sky Bridge, Spiral Well, Perspective Gauntlet,
  The Clockwork and Nightmare. Ladders, perspective bridges, golden cubes and doors between
  zones. The Nightmare door needs 12 cubes; world 1-10 is a near-impossible chain of 1×1
  pillar leaps, 3-cell gaps, rise-2 jumps and mandatory perspective drops. Clearing the
  last world shows "FEZ WORLD COMPLETE!".
- **Alien swarms everywhere**: every world has a deterministic swarm of `invader` aliens
  (16 → 48 per world, ~284 total, biggest swarm in 1-10; some are giant). They orbit in 3D,
  rotate with the world, hurt on touch (player respawns with brief invulnerability), can be
  stomped from above (bounce + particles + `ZAPPED` counter) and respawn after a few
  seconds. HUD shows `ALIENS alive/total  ZAPPED n`; online host simulates the swarm and
  sends the alive bitmask + swarm clock in snapshots so the guest sees the same aliens.
- **Hidden FEZ WORLD** (press `F` twice on the menu; touch fallback: tap the title 5 times):
  three secret lines `SECRET: FEZ WORLD` (1P), `SECRET: FEZ WORLD 2P` (local co-op) and
  `SECRET: FEZ WORLD ONLINE` (host a room; requires `node server.js`). A shorter 6-room
  version of the same engine. Online: host copies the `?fez=<room>` link and sends it to
  Player 2, who just opens it; host simulates and sends WebRTC snapshots, guest sends
  inputs; both must reach the door together.
- Two playable characters (Nadya, Mark), 1P / local 2P / online co-op.
- **LEGO invaders & ROBBO title**: all aliens (menu, 2D levels, FEZ worlds) are drawn as
  green LEGO brick robots — two studs on top, glossy brick body, white eyes, animated
  LEGO feet. On the start screen a swarm of 90 of them periodically flies in from the
  screen edges, forms the word **ROBBO** at the bottom (5×7 pixel letters R-O-B-B-O, one
  invader per pixel), marches in place for ~4 seconds, then scatters upwards; it repeats
  about every 18 seconds.
- **Pipe hiding (2D mode)**: stand anywhere on top of a pipe (even perched on its edge) and
  press down — `S` for P1, `↓` for P2, or the on-screen `DOWN` button — to hide inside. A
  `S / ↓ HIDE` prompt appears while you stand on a pipe. Hiding lasts `2s × pipe height`
  (2 blocks — 4 s, 3 — 6 s, 4 — 8 s); a green→red bar above the pipe shows the remaining time.
  While hidden you cannot move, shoot or be hurt by enemies, shells, piranha plants, bombs or
  the boss, and hunger pauses. Press `W` (P1) / `↑` (P2) to climb out early, or the timer runs
  out and you pop out automatically. Piranha plants tuck into their pipe whenever a player is
  standing on top of it or hiding inside, so every pipe is safe to hide in.
- **No timer (2D levels)**: the level timer is gone from the HUD and never runs out — only
  hunger, enemies or falling can kill you (no time-up game over).
- **Saved progress (2D levels)**: progress auto-saves to `localStorage` at every level start
  and every checkpoint (level, mode 1P/2P, hunger on/off, difficulty, score, coins,
  checkpoint column). When a save exists the menu shows a blinking green
  `CONTINUE 1-N  [C]` button (tap it or press `C`): the game resumes on that level at the
  saved checkpoint with the saved score/coins/mode/difficulty and all earlier checkpoints
  already lit. Clearing level 1-10 wipes the save. Saves are per browser/profile.
- **Difficulty (2D levels)**: the menu's top-right badge shows `◀ EASY / NORMAL / HARD ▶`
  (press `←`/`→` or tap it; the choice is remembered and can be changed for a saved game
  too). HUD shows `DIFF`. Effects: enemy (goomba/koopa) speed ×0.65 / ×1 / ×1.5; hunger
  drain ×0.5 / ×1 / ×1.6; invader bomb fall speed ×0.75 / ×1 / ×1.3.
- **Very many enemies (2D levels)**: every 2D level has a horde of goombas and koopas
  (~62% goombas / 38% koopas) — `(300 + (level-1)·25) × 10 × 1 000 000 000` =
  3 000 000 000 000 … 5 250 000 000 000 (3–5.25 trillion) enemies per level, on top of
  the hand-placed ones. That many cannot be stored, so they are generated procedurally
  around the camera: positions cycle across
  the screen with a golden-ratio sequence, type/direction come from an index hash, standing
  surfaces are precomputed per column (ground, bricks, ?-blocks, pipe tops). Up to 700 live
  near the camera (≤70 spawned per frame, recycled when far behind, never spawned within
  28 px of a player), and the first 18 columns stay clear for spawning — the screen is a
  solid wall of enemies while staying at ~50–60 FPS; stomping/burning works as before
  (koopas turn into shells, goombas drop food).
- **Alien invasion (2D levels)**: every one of the 10 2D levels is swarmed by
  23–44 invaders — hand-placed ones plus a deterministic flock of 19–33 hovering,
  bobbing, patrolling aliens across the sky (1–4 on screen at once, 16% are 1.5× big and
  tinted). Off-screen aliens park (no AI/timers) so the swarm stays cheap. Shoot them
  (500 pts), stomp them from above or burn them with fire; touching one hurts. Every killed
  alien drops food that pops out and falls to the ground (big 1.5× aliens drop two pieces),
  so shooting the swarm also feeds you (+hunger, like goomba food).
- **Mushrooms instead of coins (2D levels)**: every coin is replaced by a red fire
  mushroom. Floating pickups are bobbing `mushroom_red` power-ups (touch = fire power for
  10 s, +200 pts, HUD counter renamed `COINS` → `FIRE`). `?` blocks and hidden blocks pop
  out a random mushroom instead of a coin: 50/50 red fire (`mushroom_red`, fire 10 s) or
  blue low-gravity (`mushroom_blue`, ×0.5 gravity 12 s), +1000 pts on pickup.
- **3× lucky blocks (2D levels)**: every level gets 2 extra `?` blocks for each
  hand-placed one (seeded placement in empty spots above a floor, away from coins), so
  there are 3× as many lucky blocks (e.g. 1-1: 43 → 129; levels 2–10: 30–57 each), and
  3× as many hidden lucky blocks (6 → 18 per level).
- **Fast-firing aliens (2D levels)**: each alien shot is one bullet (a single falling
  bomb); aliens fire every 900–1500 ms (3× slower than the earlier 300–500 ms burst, but
  still ~3× faster than the original 3–5 s cooldown; no cap on simultaneous bombs). Bombs
  fall at 150 px/s (×0.75 EASY / ×1.3 HARD), hurt on touch and vanish on terrain; hiding in
  a pipe keeps you safe from them.
- Classic 2D platformer (`GameScene`, levels 1-10, checkpoints, hunger, boss) is the main
  game launched by the normal 1P/2P menu modes.
- All sprites/blocks are generated at runtime — there are no image assets.

## Project layout

```
index.html                 entry point + touch controls overlay
server.js                  zero-dependency static + WebRTC signaling server (online co-op)
css/style.css              layout, pixel rendering, touch button styles
vendor/                    phaser.min.js + license
fonts/                     Press Start 2P TTF + OFL license
js/constants.js            tuning constants, colours, tiles
js/systems/                SpriteGenerator, LevelData, InputManager, TouchControls,
                           CameraManager, Storage
js/entities/               Player, enemies, projectiles, pickups, flag, boss
js/scenes/                 Boot, Menu, FezScene (FEZ engine), FezGameScene (main 10 worlds),
                           Game (legacy 2D), HUD, GameOver
```

## Credits

- [Phaser](https://phaser.io/) 3.90.0 — MIT license (`vendor/PHASER-LICENSE.txt`).
- [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) — SIL Open Font License
  (`fonts/OFL.txt`).
