// Maps a map character to the CSS class of its tile.
// "#" (barrel hiding the exit) looks like a normal barrel on purpose.
// "$" and "@" are spawn markers: the cell itself is plain floor.
const TILE_CLASS = {
    "/": "wall",
    "!": "barrel",
    "#": "barrel",
    ".": "floor",
    "E": "exit",
    "$": "floor",
    "@": "floor",
};

// Builds one div per tile, adds them all to the container, and returns
// tiles[y][x] so a tile's div can be found later without searching the page.
export function drawBoard(grid, container) {
    container.style.setProperty("--cols", grid[0].length);
    container.style.setProperty("--rows", grid.length);

    const tiles = [];
    const fragment = document.createDocumentFragment();

    for (let y = 0; y < grid.length; y++) {
        const tileRow = [];
        for (let x = 0; x < grid[y].length; x++) {
            const tile = document.createElement("div");
            tile.classList.add("tile", TILE_CLASS[grid[y][x]]);

            tileRow.push(tile);
            fragment.appendChild(tile);
        }
        tiles.push(tileRow);
    }

    container.appendChild(fragment);
    return tiles;
}

// Creates the standalone player div inside the board container and returns it
// so it can be positioned and moved independently of the static tile grid.
export function createPlayerElement(container) {
    const player = document.createElement("div");
    player.classList.add("player");
    container.appendChild(player);
    return player;
}

// Moves the player's DOM element to its current (x, y) pixel coordinates
// using GPU-composited translate3d snapped to whole pixels to avoid sub-pixel re-rasterization.
export function renderPlayer(player) {
    const rx = Math.round(player.x);
    const ry = Math.round(player.y);
    if (rx !== player.renderedX || ry !== player.renderedY) {
        player.el.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
        player.renderedX = rx;
        player.renderedY = ry;
    }

    const isShielded = player.alive && player.shieldFromDeath > 0;
    if (isShielded !== player.renderedShielded) {
        player.el.classList.toggle("shielded", isShielded);
        player.renderedShielded = isShielded;
    }
}

// Creates a standalone enemy div inside the board container and returns it.
export function createEnemyElement(container) {
    const enemy = document.createElement("div");
    enemy.classList.add("enemy");
    container.appendChild(enemy);
    return enemy;
}

// Updates the CSS transform and direction class of living enemies only when changed.
export function renderEnemies(enemies) {
    for (const enemy of enemies) {
        if (enemy.alive) {
            const rx = Math.round(enemy.x);
            const ry = Math.round(enemy.y);
            if (rx !== enemy.renderedX || ry !== enemy.renderedY) {
                enemy.el.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
                enemy.renderedX = rx;
                enemy.renderedY = ry;
            }
            if (enemy.dx !== enemy.renderedDx || enemy.dy !== enemy.renderedDy) {
                enemy.el.classList.toggle("moveRight", enemy.dx === 1);
                enemy.el.classList.toggle("moveLeft", enemy.dx === -1);
                enemy.el.classList.toggle("moveUp", enemy.dy === -1);
                enemy.el.classList.toggle("moveDown", enemy.dy === 1);
                enemy.renderedDx = enemy.dx;
                enemy.renderedDy = enemy.dy;
            }
        }
    }
}
