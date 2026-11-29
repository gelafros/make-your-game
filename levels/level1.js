import { STARTING_ENEMIES, GRID_WIDTH, GRID_HEIGHT } from "../src/config.js";

// Level legend:
//   /  wall (indestructible)      !  barrel (destructible)
//   #  barrel hiding the exit     .  empty floor
//   $  player start (spawn)       @  enemy start (spawn)
//   E  revealed exit (set by the game when the "#" barrel is destroyed; not used in level files)

// Tiles for creating a random level
const interiorTiles = ["/", "!", "."];
const pathTiles = [".", "!"];

// Check if the player can reach every barrel for not been accesible a map's area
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
    const current = queue.shift();  // removes 1st place of queue

    for (const direction of directions) {
      const nextRow = current.row + direction.row;
      const nextCol = current.col + direction.col;

      // Check if neighbour is outside the map or hit a wall ("/")
      if (nextRow < 0 || nextRow >= level.length ||
        nextCol < 0 || nextCol >= level[0].length ||
        level[nextRow][nextCol] === "/") {
        continue; // skip neighbour
      }

      const key = `${nextRow},${nextCol}`;

      if (visited.has(key)) { // skip an already visited key
        continue;
      }

      visited.add(key); // add a non visited key to the unique map (from new Set)
      queue.push({ row: nextRow, col: nextCol });
    }
  }

  // Count all non-wall tiles
  let walkableTileCount = 0;

  for (const row of level) {
    for (const tile of row) {
      if (tile !== "/") {
        walkableTileCount += 1;
      }
    }
  }

  return visited.size === walkableTileCount;  // return true if there is not unreachable area in map
}


// RANDOM LEVEL CREATOR
// ====================
export function levelCreator(enemyCount = STARTING_ENEMIES) {

  // Random coordinates for Exit point
  const exitRow = 2 + Math.floor(Math.random() * (GRID_HEIGHT - 3));  // acceptable interior position from row 2 - 7
  const exitCol = 2 + Math.floor(Math.random() * (GRID_WIDTH - 3));  // acceptable interior position from column 2 - 9
  let randomTile;
  let levelRow = [];
  let level = [];
  const enemyPositions = new Set();

  // Set random position for the enemies
  while (enemyPositions.size < enemyCount) {
    const enemyRow = 1 + Math.floor(Math.random() * (GRID_HEIGHT - 2));
    const enemyCol = 1 + Math.floor(Math.random() * (GRID_WIDTH - 2));

    const isSafeStart =
      (enemyRow === 1 && enemyCol === 2) || (enemyRow === 2 && enemyCol === 1);

    const isProtectedPath =
      (enemyRow === 1 && enemyCol >= 1 && enemyCol <= exitCol - 1) ||
      (enemyCol === exitCol - 1 && enemyRow >= 1 && enemyRow <= exitRow);

    const isExit = enemyRow === exitRow && enemyCol === exitCol;

    if (isProtectedPath || isExit || isSafeStart) {
      continue;
    }

    enemyPositions.add(`${enemyRow},${enemyCol}`);
  }


  for (let y = 0; y < GRID_HEIGHT; y++) {
    levelRow = [];  // cleans row for fullfilled in the next y iteration

    for (let x = 0; x < GRID_WIDTH; x++) {

      // The path to Exit point
      const isPathCell =
        (y === 1 && x >= 1 && x <= exitCol - 1) ||
        (x === exitCol - 1 && y >= 1 && y <= exitRow);

      // Place border walls
      if (y === 0 || y === GRID_HEIGHT - 1 || x === 0 || x === GRID_WIDTH - 1)
        levelRow.push("/"); // add wall

      // Spawn player at 1,1 position
      else if (y === 1 && x === 1)
        levelRow.push("$");

      // Give room to player for moving (avoid trapping player) in neighbour tiles from spawning position
      else if ((y === 1 && x === 2) || (y === 2 && x === 1))
        levelRow.push(".");

      // Place the Exit point 
      else if (y === exitRow && x === exitCol)
        levelRow.push("#");

      // Place before exit ONLY floor OR barrel (protect Exit from trapping through walls)
      else if (isPathCell) {
        randomTile = Math.floor(Math.random() * pathTiles.length);
        levelRow.push(pathTiles[randomTile]);
      }

      // Place Enemies
      else if (enemyPositions.has(`${y},${x}`))
        levelRow.push("@");

      // Place random wall, barrel or floor
      else {
        randomTile = Math.floor(Math.random() * interiorTiles.length);
        levelRow.push(interiorTiles[randomTile]);
      }

    }
    levelRow = levelRow.join(""); // joins the elements of an array without spaces in 1 string
    level.push(levelRow);  // add completed row to y
  }

  // Check the map for not creating an unreachable area
  if (!isMapConnected(level))
    return levelCreator(enemyCount);  // call again levelCreator if is not an acceptable map

  return level;
}