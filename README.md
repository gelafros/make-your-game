# Bomberman — Make Your Game

[![CI](https://github.com/gelafros/make-your-game/actions/workflows/ci.yml/badge.svg)](https://github.com/gelafros/make-your-game/actions/workflows/ci.yml)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6_Modules-F7DF1E?style=flat&logo=javascript&logoColor=black)
![DOM Engine](https://img.shields.io/badge/Rendering-60_FPS_DOM-38bdf8?style=flat)
![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)

A high-performance, single-player **Bomberman** arcade game built from scratch using **Vanilla JavaScript (ES6 Modules), HTML5, CSS3, and the DOM API**. Engineered without external frameworks or `<canvas>`, the engine leverages GPU-accelerated CSS compositor layers and dirty-checked DOM mutations to deliver a locked **60 FPS** experience.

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

- **Zero Dependencies & Zero Canvas:** Built strictly with native DOM elements (`<div>` grid + SVG sprites) and modular ES6 JavaScript.
- **Procedural BFS-Validated Maps:** Every level is generated dynamically and verified via a Breadth-First Search (`isMapConnected`) to guarantee full map connectivity and reachability.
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
| **Pause / Continue** | `Escape` |
| **Restart Game** | `R` *(available while Paused or on Game Over)* |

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

Unit tests use the built-in **Node.js Test Runner** (`node:test`) to verify BFS map connectivity, procedural level generation invariants, 4-corner AABB collision detection (including bomb walk-off grace), and recursive bomb chain reactions:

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
│   └── levels.js       # Procedural level generator with BFS connectivity verification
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
│   ├── style.css       # Grid layout, HUD styling, and compositor-only keyframe animations
│   └── Tileset1/       # Crisp vector (SVG) sprites for player, enemies, tiles, bombs, and exit
└── tests/
    └── engine.test.js  # Automated unit test suite for BFS, level gen, collisions, and bombs
```

---

## Performance Engineering (60 FPS)

To guarantee smooth 60 FPS rendering in the DOM without `<canvas>`, the engine applies four core optimizations:

1. **Frame-Rate Independent Physics & Delta Clamping ([`src/loop.js`](src/loop.js)):**
   - The main loop runs on `requestAnimationFrame`, computing frame delta time `dt` in seconds and clamping it to `MAX_DELTA_TIME` (`0.1s`). This prevents physics tunneling when switching tabs or dragging the window.
   - When paused, `requestAnimationFrame` continues ticking at 60 FPS while `updateGame()` exits early, ensuring zero frame drops on pause or resume.

2. **Compositor-Only Motion (`transform` & `opacity`):**
   - Moving entities (`.player` and `.enemy`) are positioned at `top: 0; left: 0` and translated exclusively via `transform: translate(x, y)`.
   - Visual feedback animations (player invincibility flicker, enemy death flash, and modal prompt pulse) animate only `opacity`, bypassing main-thread **Layout** and **Paint** stages.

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
