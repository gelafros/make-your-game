import {
    TILE_SIZE,
    BOMB_TIMER,
    BLAST_DURATION,
    BLAST_RANGE,
    MAX_BOMBS,
    BARREL_COST,
} from "./config.js";

// Directions for the cross-shaped blast: [rowOffset, colOffset].
const DIRECTIONS = [
    [-1, 0], // up
    [1, 0],  // down
    [0, -1], // left
    [0, 1],  // right
];

// Places a bomb at the player's current grid cell if none is already there
// and the active bomb limit has not been reached.
export function placeBomb(bombs, player, grid, tiles) {
    if (bombs.length >= MAX_BOMBS) {
        return;
    }

    const col = Math.floor((player.x + TILE_SIZE / 2) / TILE_SIZE);
    const row = Math.floor((player.y + TILE_SIZE / 2) / TILE_SIZE);

    // Prevent stacking multiple bombs on the exact same cell or on the revealed exit.
    if (grid[row][col] === "B" || grid[row][col] === "E") {
        return;
    }

    bombs.push({
        row,
        col,
        timer: BOMB_TIMER,
    });

    grid[row][col] = "B";
    tiles[row][col].classList.add("bomb");
}

// Updates active bomb fuses and active explosion timers using delta time (dt).
export function updateBombsAndExplosions(bombs, explosions, grid, tiles, dt, score) {
    // 1. Tick bomb fuses backwards so we can safely remove exploded bombs.
    for (let i = bombs.length - 1; i >= 0; i--) {
        const bomb = bombs[i];
        if (!bomb) {
            continue;
        }
        bomb.timer -= dt;

        if (bomb.timer <= 0) {
            bombs.splice(i, 1);
            score = detonateBomb(bomb, bombs, explosions, grid, tiles, score);
        }
    }

    // 2. Tick active explosion flames backwards and remove expired ones.
    for (let i = explosions.length - 1; i >= 0; i--) {
        const exp = explosions[i];
        exp.timer -= dt;

        if (exp.timer <= 0) {
            explosions.splice(i, 1);
            // Remove the visual class only if no other active flame occupies this cell.
            const stillBurning = explosions.some(
                (other) => other.row === exp.row && other.col === exp.col
            );
            if (!stillBurning) {
                tiles[exp.row][exp.col].classList.remove("explosion");
            }
        }
    }
    return score;
}

// Clears a bomb from the grid/DOM and triggers its cross-shaped explosion.
function detonateBomb(bomb, bombs, explosions, grid, tiles, score) {
    grid[bomb.row][bomb.col] = ".";
    tiles[bomb.row][bomb.col].classList.remove("bomb");
    return triggerExplosion(bomb.row, bomb.col, bombs, explosions, grid, tiles, score);
}

// Creates a cross-shaped explosion centered at (startRow, startCol),
// destroying barrels ("!") into floor ("."), revealing the hidden exit ("#" -> "E"),
// and chain-detonating any other bombs ("B") caught in the blast.
function triggerExplosion(startRow, startCol, bombs, explosions, grid, tiles, score) {
    let localScore = score;

    addExplosionCell(startRow, startCol, explosions, tiles);
    for (const [dRow, dCol] of DIRECTIONS) {
        for (let step = 1; step <= BLAST_RANGE; step++) {
            const r = startRow + dRow * step;
            const c = startCol + dCol * step;

            const cell = grid[r][c];

            // Indestructible walls stop the blast immediately.
            if (cell === "/") {
                break;
            }

            // Normal barrel: destroy it into floor and stop blast in this direction.
            if (cell === "!") {
                grid[r][c] = ".";
                tiles[r][c].classList.replace("barrel", "floor");
                addExplosionCell(r, c, explosions, tiles);
                localScore += BARREL_COST;
                break;
            }

            // Exit barrel: reveal the exit ("E") and stop blast in this direction.
            if (cell === "#") {
                grid[r][c] = "E";
                tiles[r][c].classList.replace("barrel", "exit");
                addExplosionCell(r, c, explosions, tiles);
                break;
            }

            // Another active bomb: chain-detonate it immediately.
            if (cell === "B") {
                const otherIdx = bombs.findIndex((b) => b.row === r && b.col === c);
                if (otherIdx !== -1) {
                    const [otherBomb] = bombs.splice(otherIdx, 1);
                    localScore = detonateBomb(otherBomb, bombs, explosions, grid, tiles, localScore);
                }
                break;
            }

            // Empty floor / spawn / revealed exit: show flame and continue.
            addExplosionCell(r, c, explosions, tiles);
        }
    }
    return localScore;
}

// Marks a single cell with an active explosion flame for BLAST_DURATION seconds.
// If the cell is already burning, refreshes its timer instead of pushing a duplicate.
function addExplosionCell(row, col, explosions, tiles) {
    tiles[row][col].classList.add("explosion");
    const existing = explosions.find((exp) => exp.row === row && exp.col === col);
    if (existing) {
        existing.timer = BLAST_DURATION;
        return;
    }
    explosions.push({
        row,
        col,
        timer: BLAST_DURATION,
    });
}
