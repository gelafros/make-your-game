import { STARTING_ENEMIES, GRID_WIDTH, GRID_HEIGHT } from "../src/config.js";

// Level legend:
//   /  wall (indestructible)      !  barrel (destructible)
//   #  barrel hiding the exit     .  empty floor
//   $  player start (spawn)       @  enemy start (spawn)
//   E  revealed exit (set by the game when the "#" barrel is destroyed; not used in level files)

// Tiles for creating a random level
const interiorTiles = ["/", "!", "."];
const pathTiles = [".", "!"];
const THEMES = ["theme-classic", "theme-fortress", "theme-bunker"];

// Creates a structured TileMap object (columns, rows, size, flat tiles array, getTile)
// matching the logical grid data model while supporting 2D grid conversion for gameplay.
export function createTileMap(name, theme, layoutRows) {
  const rows = layoutRows.length;
  const columns = layoutRows[0].length;
  const tiles = layoutRows.flatMap((row) => row.split(""));

  return {
    name,
    theme,
    columns,
    rows,
    size: columns * rows,
    tiles,
    getTile(col, row) {
      if (row < 0 || row >= this.rows || col < 0 || col >= this.columns) {
        return "/";
      }
      return this.tiles[row * this.columns + col];
    },
    setTile(col, row, value) {
      if (row >= 0 && row < this.rows && col >= 0 && col < this.columns) {
        this.tiles[row * this.columns + col] = value;
      }
    },
    toGrid() {
      const grid = [];
      for (let r = 0; r < this.rows; r++) {
        grid.push(this.tiles.slice(r * this.columns, (r + 1) * this.columns));
      }
      return grid;
    },
  };
}

// 3 Distinct Handcrafted Tile Maps (each 15x13, distinct layout, theme, and enemy patrol routes)
export const MAP_PRESETS = [
  {
    id: 1,
    name: "Classic Arena",
    theme: "theme-classic",
    layout: [
      "///////////////",
      "/$..!..!.!..../",
      "/././!/././././",
      "/..!....!...!./",
      "/././././!/././",
      "/...!.@...!.../",
      "/./!/./././!/./",
      "/..!...!...@../",
      "/././!/././././",
      "/..!....!..!../",
      "/./././././././",
      "/....!...!.@.#/",
      "///////////////",
    ],
  },
  {
    id: 2,
    name: "Brick Fortress",
    theme: "theme-fortress",
    layout: [
      "///////////////",
      "/$..!...!...!./",
      "/.///!.!.!///./",
      "/..!..!!!..!../",
      "/!./..///../.!/",
      "/..!...!...!@./",
      "/!.///...///!./",
      "/..!...!...!@./",
      "/!./..///../.!/",
      "/..!..!!!..!../",
      "/.///!.!.!///./",
      "/..!...@.!..#./",
      "///////////////",
    ],
  },
  {
    id: 3,
    name: "Steel Bunker",
    theme: "theme-bunker",
    layout: [
      "///////////////",
      "/$...!....!.../",
      "/..////.////../",
      "/!....!.!....!/",
      "/.//!.///!//../",
      "/..!...!...!@./",
      "/.//.!.!.!.//./",
      "/..!...!...!@./",
      "/.//!.///!//../",
      "/!....!.!....!/",
      "/..////.////../",
      "/...@..!...#../",
      "///////////////",
    ],
  },
];

// Check if the player can reach every barrel and the map is fully reachable
export function isMapConnected(level) {
  const queue = [{ row: 1, col: 1 }];
  const visited = new Set(["1,1"]);
  const directions = [
    { row: -1, col: 0 }, // up
    { row: 1, col: 0 },  // down
    { row: 0, col: -1 }, // left
    { row: 0, col: 1 },  // right
  ];

  while (queue.length > 0) {
    const current = queue.shift();

    for (const direction of directions) {
      const nextRow = current.row + direction.row;
      const nextCol = current.col + direction.col;

      if (
        nextRow < 0 || nextRow >= level.length ||
        nextCol < 0 || nextCol >= level[0].length ||
        level[nextRow][nextCol] === "/"
      ) {
        continue;
      }

      const key = `${nextRow},${nextCol}`;
      if (visited.has(key)) {
        continue;
      }

      visited.add(key);
      queue.push({ row: nextRow, col: nextCol });
    }
  }

  let walkableTileCount = 0;
  for (const row of level) {
    for (const tile of row) {
      if (tile !== "/") {
        walkableTileCount += 1;
      }
    }
  }

  return visited.size === walkableTileCount;
}

// RANDOM LEVEL CREATOR (Procedural BFS-validated TileMap)
export function levelCreator(enemyCount = STARTING_ENEMIES, theme = THEMES[0]) {
  while (true) {
    const exitRow = 2 + Math.floor(Math.random() * (GRID_HEIGHT - 3));
    const exitCol = 2 + Math.floor(Math.random() * (GRID_WIDTH - 3));
    let randomTile;
    let levelRow = [];
    let level = [];
    const enemyPositions = new Set();
    let attempts = 0;
    const maxAttempts = 100;

    for (let y = 0; y < GRID_HEIGHT; y++) {
      levelRow = [];

      for (let x = 0; x < GRID_WIDTH; x++) {
        const isPathCell =
          (y === 1 && x >= 1 && x <= exitCol - 1) ||
          (x === exitCol - 1 && y >= 1 && y <= exitRow);

        if (y === 0 || y === GRID_HEIGHT - 1 || x === 0 || x === GRID_WIDTH - 1)
          levelRow.push("/");
        else if (y === 1 && x === 1)
          levelRow.push("$");
        else if ((y === 1 && x === 2) || (y === 2 && x === 1))
          levelRow.push(".");
        else if (y === exitRow && x === exitCol)
          levelRow.push("#");
        else if (isPathCell) {
          randomTile = Math.floor(Math.random() * pathTiles.length);
          levelRow.push(pathTiles[randomTile]);
        } else {
          randomTile = Math.floor(Math.random() * interiorTiles.length);
          levelRow.push(interiorTiles[randomTile]);
        }
      }

      level.push(levelRow.join(""));
    }

    level = level.map((row) => row.split(""));

    while (enemyPositions.size < enemyCount && attempts < maxAttempts) {
      attempts += 1;
      const enemyRow = 1 + Math.floor(Math.random() * (GRID_HEIGHT - 2));
      const enemyCol = 1 + Math.floor(Math.random() * (GRID_WIDTH - 2));

      const isSafeStart = (enemyRow - 1) + (enemyCol - 1) >= 4;
      if (!isSafeStart) continue;

      if (
        level[enemyRow][enemyCol] === "." &&
        (level[enemyRow][enemyCol - 1] === "." || level[enemyRow][enemyCol + 1] === ".")
      ) {
        enemyPositions.add(`${enemyRow},${enemyCol}`);
        level[enemyRow][enemyCol] = "@";
      }
    }

    if (enemyPositions.size < enemyCount || !isMapConnected(level)) {
      continue;
    }

    const layout = level.map((row) => row.join(""));
    return createTileMap("Procedural Maze", theme, layout);
  }
}

// Returns a structured TileMap for a given level (Maps 1–3 use distinct presets; Level 4+ or "random" generates procedurally).
export function getTileMapForLevel(level, enemyCount = STARTING_ENEMIES, forceRandom = false) {
  if (!forceRandom && level >= 1 && level <= MAP_PRESETS.length) {
    const preset = MAP_PRESETS[level - 1];
    return createTileMap(preset.name, preset.theme, preset.layout);
  }
  const theme = THEMES[(level - 1) % THEMES.length];
  return levelCreator(enemyCount, theme);
}
