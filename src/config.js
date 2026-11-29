// Board & Movement
export const TILE_SIZE = 48; // Logical tile width/height in pixels (matches CSS --tile-size)
export const PLAYER_SPEED = 150; // Player movement speed in pixels per second
export const ENEMY_SPEED = 100; // Base enemy movement speed in pixels per second
export const GRID_WIDTH = 15; // Number of columns in generated levels
export const GRID_HEIGHT = 13; // Number of rows in generated levels
export const HITBOX_PADDING = 1; // Pixel inset so entities turn smoothly into corridors

// Loop & Viewport Layout
export const MAX_DELTA_TIME = 0.1; // Maximum frame delta (100ms) to prevent tab-switch jumps
export const VIEWPORT_PADDING = 32; // Reserved vertical padding (px) around the board

// Bombs & Explosions
export const BOMB_TIMER = 3; // Seconds before a placed bomb detonates
export const BLAST_DURATION = 0.5; // Seconds an explosion flame remains active
export const BLAST_RANGE = 1; // Reach of the cross blast in tiles from center
export const MAX_BOMBS = 3; // Maximum simultaneous active bombs on the board

// Rules, Difficulty & Scoring
export const STARTING_LIVES = 3;
export const STARTING_ENEMIES = 3;
export const MAX_ENEMIES = 10; // Maximum enemies spawned on higher levels
export const LEVELS_PER_EXTRA_ENEMY = 1; // Levels required to add +1 enemy
export const ENEMY_SPEED_INCREMENT = 10; // Extra enemy speed (px/s) added per level
export const INVINCIBILITY_DURATION = 2; // Seconds of damage immunity after losing a life
export const GAME_TIMER = 300; // Initial countdown timer on level 1 in seconds (5 minutes)
export const TIMER_DECREMENT_PER_LEVEL = 30; // Seconds subtracted from timer per level
export const MIN_GAME_TIMER = 60; // Minimum countdown timer per level in seconds (1 minute)
export const BARREL_COST = 10; // Score awarded for destroying a barrel
export const PLAYER_LIFE_COST = 50; // Score penalty when the player loses a life
export const ENEMY_LIFE_COST = 50; // Score awarded for eliminating an enemy
export const EXIT_BONUS = 100; // Score awarded for reaching the level exit
