import { MAX_DELTA_TIME } from "./config.js";

// Starts the requestAnimationFrame game loop.
// Calls update(dt) with elapsed seconds, render(), and onFps(fps) once per second.
export function startLoop(update, render, onFps) {
    let lastTime = null;
    let frames = 0;
    let fpsTime = 0;

    function tick(timestamp) {
        if (lastTime === null) {
            lastTime = timestamp;
        }

        // Convert elapsed time from milliseconds to seconds.
        // Clamp to MAX_DELTA_TIME so switching tabs doesn't cause a huge jump.
        const dt = Math.min((timestamp - lastTime) / 1000, MAX_DELTA_TIME);
        lastTime = timestamp;

        // Accumulate frames and elapsed time to report FPS once per second.
        frames += 1;
        fpsTime += dt;

        if (fpsTime >= 1) {
            const fps = Math.round(frames / fpsTime);
            if (onFps) {
                onFps(fps);
            }
            frames = 0;
            fpsTime = 0;
        }

        update(dt);
        render();
        requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
}

