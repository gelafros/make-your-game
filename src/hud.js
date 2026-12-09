import {
  TILE_SIZE,
  GRID_WIDTH,
  GRID_HEIGHT,
  VIEWPORT_PADDING,
} from "./config.js";

// HUD and overlay DOM elements queried once at module load.
const fpsDisplay = document.querySelector("#fps");
const livesInfo = document.querySelector("#lives");
const scoreInfo = document.querySelector("#score");
const timeInfo = document.querySelector("#time");
const gameOverPopup = document.querySelector("#gameover");
const overlayTitle = document.querySelector("#overlay-title");
const continueBtn = document.querySelector("#continue-btn");
const restartBtn = document.querySelector("#restart-btn");
const pressR = document.querySelector("#pressR");
const headLevel = document.querySelector("#headLevel");

if (headLevel) {
  headLevel.addEventListener("animationend", () => {
    headLevel.classList.remove("level-flash");
  });
}

// Cached HUD values to avoid redundant DOM writes when values haven't changed.
const hudCache = {
  levelLabel: null,
  lives: null,
  score: null,
  time: null,
};

// Computes a uniform scale factor (<= 1) for the entire app layout (HUD sidebar + gameboard)
// so both scale together proportionally whenever the window is smaller than their natural size.
export function fitBoardToViewport() {
  const appLayout = document.querySelector(".app-layout");
  const sidebar = document.querySelector(".sidebar");
  const game = document.querySelector("#game");

  if (!appLayout || !game) return;

  // Natural unscaled dimensions of the board and sidebar.
  const cols = Number(game.style.getPropertyValue("--cols")) || GRID_WIDTH;
  const rows = Number(game.style.getPropertyValue("--rows")) || GRID_HEIGHT;
  const boardW = cols * TILE_SIZE;
  const boardH = rows * TILE_SIZE;

  const sidebarW = sidebar ? sidebar.offsetWidth : 280;
  const sidebarH = sidebar ? sidebar.offsetHeight : 0;

  // Total natural width (sidebar + 24px gap + board) and height (taller of board or sidebar).
  const naturalW = sidebarW + 24 + boardW;
  const boardContainer = document.querySelector(".board-container");
  const naturalH = Math.max(boardContainer.offsetHeight, sidebarH);

  // Available viewport space with padding.
  const availW = Math.max(100, window.innerWidth - VIEWPORT_PADDING);
  const availH = Math.max(100, window.innerHeight - VIEWPORT_PADDING);

  // Scale both HUD and board together uniformly.
  const scale = Math.min(1, availW / naturalW, availH / naturalH);
  appLayout.style.transform = scale < 1 ? `scale(${scale})` : "";
}

// Re-fit the board whenever the window is resized.
window.addEventListener("resize", fitBoardToViewport);

// Wires up click handlers for the Pause / Game Over overlay buttons.
export function initOverlayControls(onContinue, onRestart) {
  continueBtn.addEventListener("click", () => {
    continueBtn.blur();
    onContinue();
  });
  restartBtn.addEventListener("click", () => {
    restartBtn.blur();
    onRestart();
  });
}

// Displays the modal overlay for either Pause or Game Over state.
export function showOverlay(title, isPause = false) {
  overlayTitle.textContent = title;
  gameOverPopup.classList.toggle("paused", isPause);
  gameOverPopup.classList.remove("hidden");
  continueBtn.classList.toggle("hidden", !isPause);
  pressR.textContent = isPause ? "Esc: Continue | R: Restart" : "Press R to restart";
  pressR.classList.remove("hidden");
}

// Hides the Pause / Game Over overlay.
export function hideOverlay() {
  overlayTitle.textContent = "";
  gameOverPopup.classList.add("hidden");
  gameOverPopup.classList.remove("paused");
  continueBtn.classList.add("hidden");
  pressR.classList.add("hidden");
}

// Wires up click handlers for the sidebar map selector buttons.
export function initMapSelector(onSelectMap) {
  const container = document.querySelector(".map-selector");
  if (!container) return;

  container.addEventListener("click", (e) => {
    const btn = e.target.closest(".map-btn");
    if (!btn) return;
    btn.blur();
    const raw = btn.dataset.map;
    onSelectMap(raw === "random" ? "random" : Number(raw));
  });
}

// Highlights the currently active map button in the sidebar.
export function updateActiveMapButton(activeKey) {
  for (const btn of document.querySelectorAll(".map-btn")) {
    btn.classList.toggle("active", btn.dataset.map === activeKey);
  }
}

// Updates scoreboard metrics only when values change.
export function renderHUD(state) {
  const levelLabel = state.mapName
    ? `Level ${state.level} - ${state.mapName}`
    : `Level ${state.level}`;

  if (hudCache.levelLabel !== levelLabel) {
    hudCache.levelLabel = levelLabel;
    headLevel.textContent = levelLabel;

    if (headLevel) {
      // Restart the short blink on the next frame without forcing synchronous layout.
      headLevel.classList.remove("level-flash");
      requestAnimationFrame(() => {
        headLevel.classList.add("level-flash");
      });
    }
  }

  if (hudCache.lives !== state.player.lives) {
    hudCache.lives = state.player.lives;
    livesInfo.textContent = `Lives: ${state.player.lives}`;
  }

  if (hudCache.score !== state.score) {
    hudCache.score = state.score;
    scoreInfo.textContent = `Score: ${state.score}`;
  }

  // Format remaining seconds as MM:SS and update once per second change.
  const fullTimeInSeconds = Math.ceil(state.remainingTime);
  if (hudCache.time !== fullTimeInSeconds) {
    hudCache.time = fullTimeInSeconds;
    const minutes = Math.floor(fullTimeInSeconds / 60);
    const seconds = fullTimeInSeconds % 60;
    timeInfo.textContent = `Time: ${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
}

// Updates the top-left FPS counter badge (called once per second by the loop).
export function updateFps(fps) {
  fpsDisplay.textContent = `FPS: ${fps}`;
}
