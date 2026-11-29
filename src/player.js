import { isKeyDown } from "./input.js";
import {
    TILE_SIZE,
    PLAYER_SPEED,
    STARTING_LIVES,
    INVINCIBILITY_DURATION,
    PLAYER_LIFE_COST,
    EXIT_BONUS,
} from "./config.js";
import { collidesWithMap } from "./collision.js";

// Finds the "$" spawn cell in the grid and returns the player state object
// with pixel coordinates (x, y), movement speed (px/s), and its DOM element.
export function createPlayer(grid, el) {
    for (let y = 0; y < grid.length; y++) {
        for (let x = 0; x < grid[y].length; x++) {
            if (grid[y][x] === "$") {
                return {
                    x: x * TILE_SIZE,
                    y: y * TILE_SIZE,
                    speed: PLAYER_SPEED,
                    shieldFromDeath: 0,
                    lives: STARTING_LIVES,
                    alive: true,
                    el: el,
                    exit: false,
                };
            }
        }
    }
}

// Updates the player's pixel coordinates based on held arrow keys and delta time,
// checking horizontal and vertical collisions separately so the player slides along walls.
export function updatePlayer(player, grid, explosions, dt, score) {
    if (playerReachedExit(player, grid)) {
        player.exit = true;
        score += EXIT_BONUS;
        return score;
    }

    // Player's shield from explosion countdown (shield starting when player hitByBlast)
    if (player.shieldFromDeath > 0) {
        player.shieldFromDeath -= dt;
    }

    let nextX = player.x;
    if (isKeyDown("ArrowRight") || isKeyDown("KeyD")) {
        nextX += player.speed * dt;
    }
    if (isKeyDown("ArrowLeft") || isKeyDown("KeyA")) {
        nextX -= player.speed * dt;
    }
    if (!collidesWithMap(grid, nextX, player.y, player.x, player.y)) {
        player.x = nextX;
    }

    let nextY = player.y;
    if (isKeyDown("ArrowUp") || isKeyDown("KeyW")) {
        nextY -= player.speed * dt;
    }
    if (isKeyDown("ArrowDown") || isKeyDown("KeyS")) {
        nextY += player.speed * dt;
    }
    if (!collidesWithMap(grid, player.x, nextY, player.x, player.y)) {
        player.y = nextY;
    }

    // Check if an explosion hits the player
    const col = Math.floor((player.x + TILE_SIZE / 2) / TILE_SIZE);
    const row = Math.floor((player.y + TILE_SIZE / 2) / TILE_SIZE);

    const hitByBlast = explosions.some(exp => exp.row === row && exp.col === col);
    if (hitByBlast) {
        if (player.shieldFromDeath <= 0) {
            player.lives -= 1;
            score = Math.max(0, score - PLAYER_LIFE_COST);
            player.shieldFromDeath = INVINCIBILITY_DURATION;
        }
        if (player.lives === 0) {
            player.alive = false;
            player.el.style.display = "none";
        }
    }
    return score;
}

// Check if an Enemy hits the Player
export function playerDamage(player, enemies, score) {
    const playerCol = Math.floor((player.x + TILE_SIZE / 2) / TILE_SIZE);
    const playerRow = Math.floor((player.y + TILE_SIZE / 2) / TILE_SIZE);

    for (const enemy of enemies) {
        if (!enemy.alive) {
            continue;
        }

        const enemyCol = Math.floor((enemy.x + TILE_SIZE / 2) / TILE_SIZE);
        const enemyRow = Math.floor((enemy.y + TILE_SIZE / 2) / TILE_SIZE);

        if (playerCol === enemyCol && playerRow === enemyRow) {
            if (player.shieldFromDeath <= 0) {
                player.lives -= 1;
                score = Math.max(0, score - PLAYER_LIFE_COST);
                player.shieldFromDeath = INVINCIBILITY_DURATION;
                if (player.lives === 0) {
                    player.alive = false;
                    player.el.style.display = "none";
                }
                break;
            }
        }
    }
    return score;
}

// Check if player has reached the Exit point
export function playerReachedExit(player, grid) {
    const col = Math.floor((player.x + TILE_SIZE / 2) / TILE_SIZE);
    const row = Math.floor((player.y + TILE_SIZE / 2) / TILE_SIZE);

    return grid[row][col] === "E";
}
