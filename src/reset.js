import { levelCreator } from "../levels/level1.js";
import { loadLevel } from "./load_level.js";
import {
  drawBoard,
  createPlayerElement,
  createEnemyElement,
} from "./render.js";
import { createPlayer } from "./player.js";
import { createEnemies } from "./enemy.js";
import {
  GAME_TIMER,
  TIMER_DECREMENT_PER_LEVEL,
  MIN_GAME_TIMER,
  STARTING_ENEMIES,
  MAX_ENEMIES,
  LEVELS_PER_EXTRA_ENEMY,
  ENEMY_SPEED,
  ENEMY_SPEED_INCREMENT,
  INVINCIBILITY_DURATION,
} from "./config.js";

import { fitBoardToViewport } from "./hud.js";

// Rebuilds the board and resets game state.
// resetStatus: 0 = full restart from level 1, 1 = advance to the next level.
export function resetGame(gameContainer, state, resetStatus) {
  const nextLevel = resetStatus === 1 ? state.level + 1 : 1;
  const previousLives = state.player ? state.player.lives : undefined;

  // Progressive difficulty configured via src/config.js constants.
  const enemyCount = Math.min(
    MAX_ENEMIES,
    STARTING_ENEMIES + Math.floor((nextLevel - 1) / LEVELS_PER_EXTRA_ENEMY),
  );
  const enemySpeed = ENEMY_SPEED + (nextLevel - 1) * ENEMY_SPEED_INCREMENT;
  const levelTimer = Math.max(
    MIN_GAME_TIMER,
    GAME_TIMER - (nextLevel - 1) * TIMER_DECREMENT_PER_LEVEL,
  );

  // Clear previous level's tile and entity DOM nodes.
  gameContainer.replaceChildren();

  // Generate a new connected level and create fresh DOM elements.
  const newGrid = loadLevel(levelCreator(enemyCount));
  const newTiles = drawBoard(newGrid, gameContainer);
  const playerElement = createPlayerElement(gameContainer);
  const newPlayer = createPlayer(newGrid, playerElement);
  const newEnemies = createEnemies(
    newGrid,
    () => createEnemyElement(gameContainer),
    enemySpeed,
  );

  // Grant +1 bonus life and spawn invincibility shield when advancing to the next level.
  if (resetStatus === 1) {
    newPlayer.lives = previousLives + 1;
    newPlayer.shieldFromDeath = INVINCIBILITY_DURATION;
  }

  // Replace state references with the newly created level entities.
  state.grid = newGrid;
  state.tiles = newTiles;
  state.player = newPlayer;
  state.enemies = newEnemies;
  state.bombs = [];
  state.explosions = [];
  state.remainingTime = levelTimer;
  state.timeEnded = false;
  state.pause = false;
  state.gameOver = false;
  state.level = nextLevel;

  if (resetStatus === 0) {
    state.score = 0;
  }

  fitBoardToViewport();
}
