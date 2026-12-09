// Converts a structured TileMap (or raw array of row strings) into a mutable 2D grid (grid[y][x]).
export function loadLevel(tileMap) {
    if (tileMap && typeof tileMap.toGrid === "function") {
        return tileMap.toGrid();
    }
    return tileMap.map(row => row.split(""));
}
