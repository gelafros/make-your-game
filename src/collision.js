import { TILE_SIZE, HITBOX_PADDING } from "./config.js";

// Checks whether the hitbox at (boxX, boxY) currently overlaps grid cell (row, col).
function hitboxOverlapsCell(boxX, boxY, row, col) {
    const leftCol = Math.floor((boxX + HITBOX_PADDING) / TILE_SIZE);
    const rightCol = Math.floor((boxX + TILE_SIZE - 1 - HITBOX_PADDING) / TILE_SIZE);
    const topRow = Math.floor((boxY + HITBOX_PADDING) / TILE_SIZE);
    const bottomRow = Math.floor((boxY + TILE_SIZE - 1 - HITBOX_PADDING) / TILE_SIZE);

    return col >= leftCol && col <= rightCol && row >= topRow && row <= bottomRow;
}

// Checks if a single pixel point (px, py) falls inside a solid tile
// ("/" = wall, "!" = barrel, "#" = barrel hiding exit, "B" = bomb).
// If currentX and currentY are provided and the entity is already standing on that "B" tile,
// it allows walking off the bomb until the entity leaves the cell.
export function isSolidAtPixel(grid, px, py, currentX, currentY) {
    const col = Math.floor(px / TILE_SIZE);
    const row = Math.floor(py / TILE_SIZE);

    if (row < 0 || row >= grid.length || col < 0 || col >= grid[0].length) {
        return true;
    }

    const tile = grid[row][col];
    if (tile === "/" || tile === "!" || tile === "#") {
        return true;
    }

    if (tile === "B") {
        if (currentX !== undefined && currentY !== undefined) {
            if (hitboxOverlapsCell(currentX, currentY, row, col)) {
                return false;
            }
        }
        return true;
    }

    return false;
}

// Checks if an entity's bounding box at (nextX, nextY) overlaps any solid tile
// by testing all 4 corners of the hitbox.
export function collidesWithMap(grid, nextX, nextY, currentX, currentY) {
    const left = nextX + HITBOX_PADDING;
    const right = nextX + TILE_SIZE - 1 - HITBOX_PADDING;
    const top = nextY + HITBOX_PADDING;
    const bottom = nextY + TILE_SIZE - 1 - HITBOX_PADDING;

    return (
        isSolidAtPixel(grid, left, top, currentX, currentY) ||
        isSolidAtPixel(grid, right, top, currentX, currentY) ||
        isSolidAtPixel(grid, left, bottom, currentX, currentY) ||
        isSolidAtPixel(grid, right, bottom, currentX, currentY)
    );
}
