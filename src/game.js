import { renderPlayer, renderEnemies } from "./render.js";
import { updatePlayer } from "./player.js";
import { wasKeyJustPressed, clearJustPressed } from "./input.js";
import { placeBomb, updateBombsAndExplosions } from "./bomb.js";
import { updateEnemies } from "./enemy.js";
import { resetGame } from "./reset.js";
import { showOverlay, hideOverlay, renderHUD, initOverlayControls, initMapSelector } from "./hud.js";

// Main game board container in the DOM.
const gameContainer = document.querySelector("#game");

// Initializes the game state by delegating board and entity creation to resetGame,
// registers the tab-visibility auto-pause listener, and returns the state object.
export function createGameState() {
  const state = {};
  resetGame(gameContainer, state, 0);

  // Wire up clickable Continue and Restart buttons in the overlay.
  initOverlayControls(
    () => {
      if (state.pause && !state.gameOver && state.player.alive && !state.timeEnded) {
        state.pause = false;
        hideOverlay();
      }
    },
    () => {
      if (state.pause || state.gameOver) {
        resetGame(gameContainer, state, 0);
        hideOverlay();
      }
    }
  );

  // Wire up sidebar Map 1 / Map 2 / Map 3 / Random selector buttons.
  initMapSelector((selectedMap) => {
    resetGame(gameContainer, state, 0, selectedMap);
    hideOverlay();
  });

  // Automatically pause the game if the user switches tabs or minimizes the window.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && !state.pause && !state.gameOver && state.player.alive && !state.timeEnded) {
      state.pause = true;
      showOverlay("Pause", true);
    }
  });

  return state;
}

// Marks the game as over and shows the Game Over overlay once.
function triggerGameOver(state) {
  if (!state.gameOver) {
    state.gameOver = true;
    showOverlay("Game Over", false);
  }
}

// Advances all game logic by delta time (dt in seconds) each frame.
export function updateGame(state, dt) {
  try {
    // Advance to next level when player enters the revealed exit.
    if (state.player.exit) {
      state.player.exit = false;
      resetGame(gameContainer, state, 1);
    }

    // Quick keyboard map switching (1 = Map 1, 2 = Map 2, 3 = Map 3, 4 = Random).
    if (wasKeyJustPressed("Digit1")) {
      resetGame(gameContainer, state, 0, 1);
      hideOverlay();
      return;
    }
    if (wasKeyJustPressed("Digit2")) {
      resetGame(gameContainer, state, 0, 2);
      hideOverlay();
      return;
    }
    if (wasKeyJustPressed("Digit3")) {
      resetGame(gameContainer, state, 0, 3);
      hideOverlay();
      return;
    }
    if (wasKeyJustPressed("Digit4")) {
      resetGame(gameContainer, state, 0, "random");
      hideOverlay();
      return;
    }

    // Toggle Pause menu with Escape while the game is active.
    if (wasKeyJustPressed("Escape") && state.player.alive && !state.timeEnded) {
      if (!state.pause) {
        state.pause = true;
        showOverlay("Pause", true);
      } else {
        state.pause = false;
        hideOverlay();
      }
    }

    // Restart from level 1 when R is pressed in Pause or Game Over menu.
    if ((state.pause || state.gameOver) && wasKeyJustPressed("KeyR")) {
      resetGame(gameContainer, state, 0);
      hideOverlay();
    }

    // Freeze gameplay updates while paused or after game over.
    if (state.pause || state.gameOver) {
      return;
    }

    if (!state.player.alive) {
      triggerGameOver(state);
      return;
    }

    // Tick level countdown timer.
    state.remainingTime -= dt;
    if (state.remainingTime <= 0) {
      state.remainingTime = 0;
      state.timeEnded = true;
      triggerGameOver(state);
      return;
    }

    // Update player movement and check blast collision.
    state.score = updatePlayer(state.player, state.enemies, state.grid, state.tiles, state.explosions, dt, state.score,);

    // Place a bomb on Space press (only when player is active and not respawning).
    if (!state.player.respawning && wasKeyJustPressed("Space")) {
      placeBomb(state.bombs, state.player, state.grid, state.tiles);
    }

    // Tick bomb fuses and active explosion flames.
    state.score = updateBombsAndExplosions(state.bombs, state.explosions, state.grid, state.tiles, dt, state.score,);

    // Move enemies and check if any are killed by blasts.
    state.score = updateEnemies(state.enemies, state.grid, state.explosions, dt, state.score,);

    if (!state.player.alive) {
      triggerGameOver(state);
    }
  } finally {
    clearJustPressed();
  }
}

// Synchronizes DOM visuals (HUD, player, and enemies) with the current state.
export function renderGame(state) {
  renderHUD(state);
  renderPlayer(state.player);
  renderEnemies(state.enemies);
}
