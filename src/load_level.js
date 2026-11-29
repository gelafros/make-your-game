// Converts each level(an array of row strings) into a mutable 2D array of characters (grid[y][x]).
export function loadLevel(level) {
    return level.map(row => row.split(""));
}

