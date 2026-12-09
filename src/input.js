// Tracks keys currently held down for smooth continuous actions (movement).
const heldKeys = new Set();

// Tracks keys pressed once for one-shot actions (placing a bomb, pausing).
const justPressedKeys = new Set();

// Browser keys whose default page-scrolling / button-activating behavior should be blocked.
const GAME_KEYS = new Set([
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "KeyW",
    "KeyS",
    "KeyA",
    "KeyD",
    "Space",
    "Escape",
    "KeyR",
    "Digit1",
    "Digit2",
    "Digit3",
    "Digit4",
]);

// Record key presses and block default browser scrolling for game controls.
window.addEventListener("keydown", (e) => {
    if (GAME_KEYS.has(e.code)) {
        e.preventDefault();
    }
    if (!e.repeat) {
        justPressedKeys.add(e.code);
    }
    heldKeys.add(e.code);
});

// Remove key from active sets as soon as it is released.
window.addEventListener("keyup", (e) => {
    heldKeys.delete(e.code);
    justPressedKeys.delete(e.code);
});

// Clear all held keys if the browser tab loses focus (e.g. Alt+Tab).
window.addEventListener("blur", () => {
    heldKeys.clear();
    justPressedKeys.clear();
});

// Returns true every frame while the key is held down.
export function isKeyDown(code) {
    return heldKeys.has(code);
}

// Returns true only once per key press (consumes the press on first check).
export function wasKeyJustPressed(code) {
    if (justPressedKeys.has(code)) {
        justPressedKeys.delete(code);
        return true;
    }
    return false;
}

// Clears any unconsumed one-shot key presses at the end of a frame.
export function clearJustPressed() {
    justPressedKeys.clear();
}
