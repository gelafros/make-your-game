import test from "node:test";
import assert from "node:assert/strict";

import {
    TILE_SIZE,
    GRID_WIDTH,
    GRID_HEIGHT,
    BOMB_TIMER,
    BLAST_DURATION,
    MAX_BOMBS,
    BARREL_COST,
    ENEMY_LIFE_COST,
} from "../src/config.js";
import { loadLevel } from "../src/load_level.js";
import {
    createTileMap,
    MAP_PRESETS,
    isMapConnected,
    levelCreator,
    getTileMapForLevel,
} from "../levels/levels.js";
import { isSolidAtPixel, collidesWithMap } from "../src/collision.js";
import { placeBomb, updateBombsAndExplosions } from "../src/bomb.js";
import { createEnemies, updateEnemies } from "../src/enemy.js";

function createMockTiles(rows, cols) {
    return Array.from({ length: rows }, () =>
        Array.from({ length: cols }, () => {
            const classes = new Set();
            return {
                classList: {
                    add: (...names) => names.forEach((n) => classes.add(n)),
                    remove: (...names) => names.forEach((n) => classes.delete(n)),
                    replace: (oldClass, newClass) => {
                        classes.delete(oldClass);
                        classes.add(newClass);
                    },
                    contains: (name) => classes.has(name),
                },
            };
        })
    );
}

test("loadLevel parses string rows and TileMap objects into mutable 2D grids", () => {
    const raw = ["///", "/$/", "///"];
    const grid = loadLevel(raw);
    assert.equal(grid.length, 3);
    assert.deepEqual(grid[1], ["/", "$", "/"]);
    grid[1][1] = ".";
    assert.equal(raw[1], "/$/", "Original level strings must remain immutable");

    const tileMap = createTileMap("Test", "theme-classic", raw);
    assert.equal(tileMap.columns, 3);
    assert.equal(tileMap.rows, 3);
    assert.equal(tileMap.size, 9);
    assert.equal(tileMap.getTile(1, 1), "$");
    assert.equal(tileMap.getTile(-1, 0), "/", "Out-of-bounds getTile must return wall");
    assert.equal(tileMap.getTile(99, 99), "/", "Out-of-bounds getTile must return wall");

    const mapGrid = loadLevel(tileMap);
    assert.deepEqual(mapGrid[1], ["/", "$", "/"]);
    mapGrid[1][1] = ".";
    assert.equal(tileMap.getTile(1, 1), "$", "Mutating loaded grid must not mutate TileMap");
});

test("MAP_PRESETS provide 3 distinct, BFS-connected 15x13 themed maps", () => {
    assert.equal(MAP_PRESETS.length, 3);
    const themes = new Set();
    const layouts = new Set();

    for (const preset of MAP_PRESETS) {
        const tileMap = createTileMap(preset.name, preset.theme, preset.layout);
        const grid = loadLevel(tileMap);

        assert.equal(tileMap.columns, GRID_WIDTH);
        assert.equal(tileMap.rows, GRID_HEIGHT);
        assert.equal(tileMap.size, GRID_WIDTH * GRID_HEIGHT);
        assert.equal(grid[1][1], "$");
        assert.equal(isMapConnected(grid), true);

        const flat = tileMap.tiles.join("");
        assert.equal([...flat].filter((c) => c === "#").length, 1);
        assert.equal([...flat].filter((c) => c === "@").length >= 3, true);

        themes.add(preset.theme);
        layouts.add(flat);
    }

    assert.equal(themes.size, 3, "Each preset map must have a distinct theme");
    assert.equal(layouts.size, 3, "Each preset map must have a distinct layout");
});

test("getTileMapForLevel returns preset maps for levels 1-3 and procedural maps for level 4+ or random", () => {
    assert.equal(getTileMapForLevel(1).name, "Classic Arena");
    assert.equal(getTileMapForLevel(2).name, "Brick Fortress");
    assert.equal(getTileMapForLevel(3).name, "Steel Bunker");

    const level4 = getTileMapForLevel(4, 5);
    assert.equal(level4.name, "Procedural Maze");
    assert.equal(isMapConnected(level4.toGrid()), true);

    const forcedRandom = getTileMapForLevel(1, 4, true);
    assert.equal(forcedRandom.name, "Procedural Maze");
    assert.equal(isMapConnected(forcedRandom.toGrid()), true);
});

test("isMapConnected validates connected and disconnected maps via BFS", () => {
    const connected = [
        "/////",
        "/$..#",
        "/.!./",
        "/////",
    ];
    assert.equal(isMapConnected(connected), true);

    const disconnected = [
        "/////",
        "/$.//",
        "///./",
        "/////",
    ];
    assert.equal(isMapConnected(disconnected), false);
});

test("levelCreator generates valid, BFS-connected 15x13 TileMaps with required entities", () => {
    for (let i = 0; i < 10; i++) {
        const enemyCount = 4;
        const tileMap = levelCreator(enemyCount);
        const level = tileMap.toGrid();

        assert.equal(tileMap.rows, GRID_HEIGHT);
        assert.equal(tileMap.columns, GRID_WIDTH);
        assert.equal(tileMap.size, GRID_WIDTH * GRID_HEIGHT);
        assert.equal(level.length, GRID_HEIGHT);
        for (const row of level) {
            assert.equal(row.length, GRID_WIDTH);
        }

        // Player spawn at (1, 1) with safe L-shaped starting clearance
        assert.equal(tileMap.getTile(1, 1), "$");
        assert.equal(tileMap.getTile(2, 1), ".");
        assert.equal(tileMap.getTile(1, 2), ".");

        // Exactly 1 hidden exit ("#") and expected number of enemies ("@")
        const exitCount = tileMap.tiles.filter((c) => c === "#").length;
        const spawnedEnemies = tileMap.tiles.filter((c) => c === "@").length;
        assert.equal(exitCount, 1);
        assert.equal(spawnedEnemies, enemyCount);
        assert.equal(isMapConnected(level), true);
    }
});

test("collision detection handles walls, barrels, bounds, and bomb walk-off grace", () => {
    const grid = loadLevel([
        "/////",
        "/$.!/",
        "/.B#/",
        "/////",
    ]);

    // Out-of-bounds is solid
    assert.equal(isSolidAtPixel(grid, -5, -5), true);

    // Wall ("/"), barrel ("!"), and hidden exit barrel ("#") are solid
    assert.equal(isSolidAtPixel(grid, 0, 0), true);
    assert.equal(isSolidAtPixel(grid, 3 * TILE_SIZE + 10, 1 * TILE_SIZE + 10), true);
    assert.equal(isSolidAtPixel(grid, 3 * TILE_SIZE + 10, 2 * TILE_SIZE + 10), true);

    // Empty floor (".") and spawn ("$") are walkable
    assert.equal(isSolidAtPixel(grid, 1 * TILE_SIZE + 10, 1 * TILE_SIZE + 10), false);
    assert.equal(isSolidAtPixel(grid, 2 * TILE_SIZE + 10, 1 * TILE_SIZE + 10), false);

    // Bomb ("B") at (row 2, col 2) is solid from outside, but walkable if entity is already overlapping it
    const bombPx = 2 * TILE_SIZE;
    const bombPy = 2 * TILE_SIZE;
    assert.equal(isSolidAtPixel(grid, bombPx + 10, bombPy + 10), true);
    assert.equal(isSolidAtPixel(grid, bombPx + 10, bombPy + 10, bombPx, bombPy), false);

    // Bounding-box check via collidesWithMap
    assert.equal(collidesWithMap(grid, 1 * TILE_SIZE, 1 * TILE_SIZE), false);
    assert.equal(collidesWithMap(grid, 0, 0), true);
});

test("bomb placement, detonation, barrel destruction, exit reveal, and chain reactions", () => {
    const grid = loadLevel([
        "///////",
        "/$.!..#",
        "/...../",
        "///////",
    ]);
    // Place hidden exit at (1, 3) next to barrel at (1, 2)
    grid[1][2] = "!";
    grid[2][1] = "#";

    const tiles = createMockTiles(grid.length, grid[0].length);
    const bombs = [];
    const explosions = [];
    const player = { x: 1 * TILE_SIZE, y: 1 * TILE_SIZE };

    // Place first bomb at (1, 1)
    placeBomb(bombs, player, grid, tiles);
    assert.equal(bombs.length, 1);
    assert.equal(grid[1][1], "B");
    assert.equal(tiles[1][1].classList.contains("bomb"), true);

    // Duplicate bomb on same cell is ignored
    placeBomb(bombs, player, grid, tiles);
    assert.equal(bombs.length, 1);

    // Advance time to detonate bomb (destroys barrel at (1,2) and reveals exit at (2,1))
    let score = 0;
    score = updateBombsAndExplosions(bombs, explosions, grid, tiles, BOMB_TIMER - 0.1, score);
    assert.equal(bombs.length, 1, "Bomb should still be ticking before BOMB_TIMER");

    score = updateBombsAndExplosions(bombs, explosions, grid, tiles, 0.2, score);
    assert.equal(bombs.length, 0);
    assert.equal(grid[1][2], ".");
    assert.equal(grid[2][1], "E");
    assert.equal(score, BARREL_COST);
    assert.equal(explosions.length > 0, true);

    // Advance time to clear explosion flames
    updateBombsAndExplosions(bombs, explosions, grid, tiles, BLAST_DURATION + 0.1, score);
    assert.equal(explosions.length, 0);

    // Chain reaction test: bomb at (1, 2) triggers bomb at (1, 3) immediately
    placeBomb(bombs, { x: 2 * TILE_SIZE, y: 1 * TILE_SIZE }, grid, tiles);
    placeBomb(bombs, { x: 3 * TILE_SIZE, y: 1 * TILE_SIZE }, grid, tiles);
    bombs[0].timer = 0.05;
    bombs[1].timer = MAX_BOMBS; // far from expiring on its own
    updateBombsAndExplosions(bombs, explosions, grid, tiles, 0.1, score);
    assert.equal(bombs.length, 0, "Adjacent bomb must chain-detonate in the same update");
});

test("enemies spawn on '@' markers, patrol open corridors, and die with score bonus on blast", () => {
    const grid = loadLevel([
        "///////",
        "/..@../",
        "///////",
    ]);
    const createMockEl = () => {
        const classes = new Set();
        return {
            classList: {
                add: (c) => classes.add(c),
                contains: (c) => classes.has(c),
            },
        };
    };

    const enemies = createEnemies(grid, createMockEl, 100);
    assert.equal(enemies.length, 1);
    assert.equal(enemies[0].alive, true);
    assert.equal(enemies[0].x, 3 * TILE_SIZE);
    assert.equal(enemies[0].y, 1 * TILE_SIZE);

    // Move along open horizontal corridor without explosions
    const startX = enemies[0].x;
    let score = updateEnemies(enemies, grid, [], 0.1, 0);
    assert.notEqual(enemies[0].x, startX, "Enemy should move along open corridor");
    assert.equal(score, 0);

    // Trigger an explosion on the enemy's current tile
    const col = Math.floor((enemies[0].x + TILE_SIZE / 2) / TILE_SIZE);
    const row = Math.floor((enemies[0].y + TILE_SIZE / 2) / TILE_SIZE);
    score = updateEnemies(enemies, grid, [{ row, col, timer: 0.5 }], 0.016, score);
    assert.equal(enemies[0].alive, false);
    assert.equal(enemies[0].el.classList.contains("dying"), true);
    assert.equal(score, ENEMY_LIFE_COST);
});
