import { startLoop } from "./loop.js";
import { createGameState, updateGame, renderGame } from "./game.js";
import { updateFps } from "./hud.js";

// Initialize game state and DOM board once on startup.
const state = createGameState();

// Start the 60 FPS requestAnimationFrame loop.
startLoop(
  (dt) => updateGame(state, dt),
  () => renderGame(state),
  updateFps,
);
