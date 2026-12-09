# Bomberman — Make Your Game

[![CI](https://github.com/gelafros/make-your-game/actions/workflows/ci.yml/badge.svg)](https://github.com/gelafros/make-your-game/actions/workflows/ci.yml)
[![Play Live](https://img.shields.io/badge/Demo-Play_Live-22c55e?style=flat&logo=githubpages&logoColor=white)](https://gelafros.github.io/make-your-game/)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6_Modules-F7DF1E?style=flat&logo=javascript&logoColor=black)
![DOM Engine](https://img.shields.io/badge/Rendering-60_FPS_DOM-38bdf8?style=flat)
![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)

A high-performance, single-player **Bomberman** arcade game built from scratch using **Vanilla JavaScript (ES6 Modules), HTML5, CSS3, and the DOM API**. Engineered without external frameworks or `<canvas>`, the engine leverages GPU-accelerated CSS compositor layers and dirty-checked DOM mutations to deliver a locked **60 FPS** experience.

**[Play the live demo in your browser →](https://gelafros.github.io/make-your-game/)**

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Gameplay & Scoring](#gameplay--scoring)
- [Controls](#controls)
- [Getting Started](#getting-started)
- [Running Tests](#running-tests)
- [Architecture & Project Structure](#architecture--project-structure)
- [Performance Engineering (60 FPS)](#performance-engineering-60-fps)

---

## Overview

In **Bomberman**, the player navigates a procedurally generated `15 × 13` grid arena filled with indestructible stone walls, destructible wooden barrels, and patrolling enemies. By strategically placing time-delayed bombs, the player clears barrels to uncover a hidden exit leading to the next level while avoiding enemy contact and blast waves before the countdown timer expires.

---

## Key Features

- **Zero Dependencies & Zero Canvas:** Built strictly with native DOM elements (`<div>` grid + single combined SVG sprite sheet) and modular ES6 JavaScript.
- **Single Combined Tileset Sprite Sheet:** All 11 game tiles and entity sprites (3 themed walls, barrel, exit, bomb, player, and 4 enemy directions) are grouped into a single [`static/tileset.svg`](static/tileset.svg) image and sliced via CSS `background-position` in 1 HTTP request.
- **3 Distinct Maps + Procedural Engine:** Includes a structured `TileMap` engine (`columns`, `rows`, `size`, `tiles`, `getTile(col, row)`) with 3 distinct themed maps (**Map 1: Classic Arena**, **Map 2: Brick Fortress**, **Map 3: Steel Bunker**) plus BFS-validated procedural maps (`isMapConnected`) for Level 4+ and **Random** mode.
- **Progressive Difficulty Scaling:** Advancing through levels increases enemy count (`+1` every level, starting at `3` up to `10`), enemy movement speed (`+10 px/s` per level), and reduces the level countdown timer by `30s` per level (down to a `01:00` minimum).
- **Recursive Bomb Chain Reactions:** Up to `3` active bombs can be placed at once; any bomb caught in another bomb's cross-shaped blast detonates immediately.
- **Autonomous Enemy AI:** Enemies patrol corridors, treat walls, barrels, and active bombs as solid obstacles, and dynamically select non-reversing open paths at intersections.
- **Responsive Viewport Scaling:** Side-by-side left HUD sidebar and right arena automatically scale via CSS transforms to fit any window size without scrollbars or layout overlap.
- **Resilient State Management:** Full Pause/Resume (`Escape` or clickable **Continue** button), instant Restart (`R` or clickable **Restart** button), player respawn with invincibility shield, and automatic pause when switching browser tabs (`visibilitychange`).

---

## Gameplay & Scoring

| Mechanic | Details |
| :--- | :--- |
| **Starting Lives** | `3` lives (persisted across levels). |
| **Damage & Shield** | Losing a life deducts `-50 pts` (minimum `0`) and grants a `2.0s` invincibility shield with an opacity flicker. |
| **Barrel Destroyed** | `+10 pts` per barrel destroyed by a bomb blast. |
| **Enemy Eliminated** | `+50 pts` per enemy caught in a bomb blast. |
| **Level Cleared** | `+100 pts`, `+1 life`, and a `2.0s` spawn invincibility shield upon entering the revealed exit (`E`). |
| **Level Timer** | Starts at `05:00` (`300s`) on Level 1 and decreases by `30s` each level (minimum `01:00`). Reaching `00:00` or `0` lives triggers **Game Over**. |

---

## Controls

| Action | Keybinding |
| :--- | :--- |
| **Move Player** | `↑` `↓` `←` `→` (Arrow Keys) or `W` `A` `S` `D` |
| **Place Bomb** | `Space` |
| **Switch Map** | `1` `2` `3` (Maps 1–3), `4` (Random), or sidebar **Maps** buttons |
| **Pause / Continue** | `Escape` (or **Continue** button) |
| **Restart Game** | `R` *(available while Paused or on Game Over, or **Restart** button)* |

---

## Getting Started

### Prerequisites

- **Python 3** (or Node.js / any static HTTP server for serving ES modules over HTTP).
- A modern desktop web browser (Chrome, Firefox, Edge, or Safari).

### Run Locally

Clone the repository and start the local server from the project root:

```bash
# Using Make (starts Python HTTP server on port 8080)
make

# Or run directly with Python / npm:
python3 -m http.server 8080
```

Open **[http://localhost:8080](http://localhost:8080)** in your browser.

---

## Running Tests

Unit tests use the built-in **Node.js Test Runner** (`node:test`) to verify `TileMap` modeling, all 3 themed preset maps, BFS map connectivity, procedural level generation invariants, 4-corner AABB collision detection (including bomb walk-off grace), recursive bomb chain reactions, and enemy AI elimination:

```bash
npm test
# or directly:
node --test tests/*.test.js
```

---

## Architecture & Project Structure

The codebase follows a modular separation of concerns:

```text
make-your-game/
├── .github/workflows/
│   └── ci.yml          # GitHub Actions CI pipeline running Node.js unit tests
├── index.html          # Application shell: side-by-side left HUD sidebar and right gameboard
├── Makefile            # Development server automation (port 8080)
├── package.json        # ES module configuration and test runner script
├── LICENSE             # MIT License
├── README.md           # Project documentation
├── levels/
│   └── levels.js       # Structured TileMap engine, 3 distinct themed maps, and BFS procedural generator
├── src/
│   ├── main.js         # Minimal entry point: initializes state and boots the 60 FPS loop
│   ├── game.js         # Core orchestrator: createGameState(), updateGame(), renderGame()
│   ├── loop.js         # requestAnimationFrame loop with delta-time clamping & FPS counter
│   ├── config.js       # Single source of truth for dimensions, physics, timers, and scoring
│   ├── input.js        # Set-based keyboard manager for continuous held keys & one-shot actions
│   ├── player.js       # Player spawn, axis-separated movement, damage shield, and exit check
│   ├── enemy.js        # Enemy spawn, corridor patrol, intersection turning, and blast death
│   ├── bomb.js         # Bomb placement, fuse timers, and recursive cross-shaped explosions
│   ├── collision.js    # 4-corner AABB hitbox collision detection with corridor corner padding
│   ├── render.js       # DocumentFragment board builder and cached entity transform renderer
│   ├── hud.js          # Cached HUD DOM writer, modal overlays, and responsive viewport scaler
│   ├── reset.js        # Clean DOM/state teardown and rebuild for restarts and level progression
│   └── load_level.js   # Parses level row strings into a mutable 2D character grid
├── static/
│   ├── style.css       # Grid layout, map themes, sprite slicing, and compositor-only animations
│   ├── tileset.svg     # Single combined 11-tile SVG sprite sheet (1 HTTP request)
│   └── Tileset1/       # Source vector sprites (favicon)
└── tests/
    └── engine.test.js  # Automated unit test suite for TileMap, BFS, collisions, bombs, and enemy AI
```

---

## Performance Engineering (60 FPS)

To guarantee smooth 60 FPS rendering in the DOM without `<canvas>`, the engine applies four core optimizations:

1. **Frame-Rate Independent Physics & Delta Clamping ([`src/loop.js`](src/loop.js)):**
   - The main loop runs on `requestAnimationFrame`, computing frame delta time `dt` in seconds and clamping it to `MAX_DELTA_TIME` (`0.1s`). This prevents physics tunneling when switching tabs or dragging the window.
   - When paused, `requestAnimationFrame` continues ticking at 60 FPS while `updateGame()` exits early, ensuring zero frame drops on pause or resume.

2. **Compositor-Only Motion (`transform` & `opacity`):**
   - Moving entities (`.player` and `.enemy`) are positioned at `top: 0; left: 0` and translated exclusively via whole-pixel `transform: translate3d(x, y, 0)` to avoid sub-pixel re-rasterization.
   - Visual feedback animations (title glow, player invincibility flicker, enemy death flash, and modal prompt pulse) animate only `opacity`, bypassing main-thread **Layout** and **Paint** stages.
   - HUD level-change flashes restart via `requestAnimationFrame` without forcing synchronous layout reflow.

3. **Disciplined Layer Promotion ("Minimal but Not Zero"):**
   - Only dynamic entities (`.player`, `.enemy`, and the pulsing overlay prompt `#pressR`) are promoted to dedicated GPU compositor layers via `will-change`.
   - All `15 × 13` (`195`) grid tiles remain on a single shared background layer to minimize GPU memory overhead.

4. **Dirty-Checked DOM Writes & Node Reuse ([`src/hud.js`](src/hud.js), [`src/render.js`](src/render.js)):**
   - **HUD Caching:** `hudCache` tracks the last rendered `Level`, `Lives`, `Score`, and `Time` (in whole seconds), writing to `textContent` only when a value changes.
   - **Entity Caching:** `renderPlayer()` and `renderEnemies()` compare current coordinates and direction vectors against cached values (`renderedX`, `renderedY`, `renderedDx`, `renderedDy`, `renderedShielded`) before touching the DOM.
   - **Zero Runtime Allocations:** The tile grid is batch-inserted once per level via a `DocumentFragment` and indexed in a 2D array (`tiles[row][col]`). Bomb placement, barrel destruction, and explosion flames mutate CSS classes in-place with zero `querySelector` calls or per-frame node allocations.

---

## License

Released under the [MIT License](LICENSE).
