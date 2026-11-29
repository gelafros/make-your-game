import { TILE_SIZE, ENEMY_SPEED, ENEMY_LIFE_COST } from "./config.js";
import { collidesWithMap, isSolidAtPixel } from "./collision.js";

// Cardinal directions [dx, dy]: up, down, left, right.
const DIRS = [
    [0, -1], // up
    [0, 1],  // down
    [-1, 0], // left
    [1, 0],  // right
];

// Scans the grid for "@" markers and creates an enemy state object for each one.
export function createEnemies(grid, createEl, speed = ENEMY_SPEED) {
    const enemies = [];

    for (let y = 0; y < grid.length; y++) {
        for (let x = 0; x < grid[y].length; x++) {
            if (grid[y][x] === "@") {
                const px = x * TILE_SIZE;   // transform position of grid in px
                const py = y * TILE_SIZE;
                const [dx, dy] = pickRandomOpenDirection(grid, x, y, 0, 0);

                enemies.push({
                    x: px,
                    y: py,
                    dx,
                    dy,
                    lastTurnCol: x,
                    lastTurnRow: y,
                    speed,
                    alive: true,
                    el: createEl(),
                });
            }
        }
    }

    return enemies;
}

// Collects all walkable cardinal directions from cell (col, row) and picks one at random.
// If more than one direction is open, avoids immediately reversing 180° unless necessary.
function pickRandomOpenDirection(grid, col, row, curDx, curDy) {
    const openDirs = [];

    for (const [dx, dy] of DIRS) {
        const checkX = (col + dx) * TILE_SIZE + TILE_SIZE / 2;
        const checkY = (row + dy) * TILE_SIZE + TILE_SIZE / 2;
        if (!isSolidAtPixel(grid, checkX, checkY)) {
            openDirs.push([dx, dy]);
        }
    }

    if (openDirs.length === 0) {
        return [0, 0];
    }

    // If multiple paths are open, filter out the 180-degree reverse direction
    // so the enemy doesn't jitter back and forth when choosing at intersections.
    if (openDirs.length > 1 && (curDx !== 0 || curDy !== 0)) {
        const nonReverse = openDirs.filter(
            ([dx, dy]) => !(dx === -curDx && dy === -curDy)
        );
        if (nonReverse.length > 0) {
            const idx = Math.floor(Math.random() * nonReverse.length);
            return nonReverse[idx];
        }
    }

    const idx = Math.floor(Math.random() * openDirs.length);
    return openDirs[idx];
}

// Updates all living enemies: checks if killed by an explosion, moves along the grid,
// and randomly picks an open direction (up, down, left, right) at intersections or obstacles.
export function updateEnemies(enemies, grid, explosions, dt, score) {
    for (const enemy of enemies) {
        if (!enemy.alive) {
            continue;
        }

        const col = Math.floor((enemy.x + TILE_SIZE / 2) / TILE_SIZE);
        const row = Math.floor((enemy.y + TILE_SIZE / 2) / TILE_SIZE);

        // Check if an active explosion is on the enemy's current tile.
        const hitByBlast = explosions.some((exp) => exp.row === row && exp.col === col);
        if (hitByBlast) {
            score += ENEMY_LIFE_COST;
            enemy.el.classList.add("dying");    // add flashlight dying effect
            enemy.alive = false;
            continue;
        }

        // If enemy was boxed in and a barrel next to it just blew up, start moving.
        if (enemy.dx === 0 && enemy.dy === 0) {
            const [newDx, newDy] = pickRandomOpenDirection(grid, col, row, 0, 0);
            enemy.dx = newDx;
            enemy.dy = newDy;
            continue;
        }

        // When entering a new tile and close to its center, randomly decide direction at intersections.
        const tileCenterX = col * TILE_SIZE;
        const tileCenterY = row * TILE_SIZE;
        const distToCenter = Math.hypot(enemy.x - tileCenterX, enemy.y - tileCenterY);

        if (
            (col !== enemy.lastTurnCol || row !== enemy.lastTurnRow) &&
            distToCenter <= enemy.speed * dt
        ) {
            enemy.x = tileCenterX;
            enemy.y = tileCenterY;
            enemy.lastTurnCol = col;
            enemy.lastTurnRow = row;

            const [newDx, newDy] = pickRandomOpenDirection(
                grid,
                col,
                row,
                enemy.dx,
                enemy.dy
            );
            enemy.dx = newDx;
            enemy.dy = newDy;
        }

        const nextX = enemy.x + enemy.dx * enemy.speed * dt;
        const nextY = enemy.y + enemy.dy * enemy.speed * dt;

        // Pass no currentX/currentY so bombs ("B") are always treated as solid obstacles for enemies.
        if (!collidesWithMap(grid, nextX, nextY)) {
            enemy.x = nextX;
            enemy.y = nextY;
        } else {
            // Blocked by wall/barrel/bomb: snap to current tile and pick a random open direction.
            enemy.x = tileCenterX;
            enemy.y = tileCenterY;
            enemy.lastTurnCol = col;
            enemy.lastTurnRow = row;

            const [newDx, newDy] = pickRandomOpenDirection(
                grid,
                col,
                row,
                enemy.dx,
                enemy.dy
            );
            enemy.dx = newDx;
            enemy.dy = newDy;
        }
    }
    return score;
}
