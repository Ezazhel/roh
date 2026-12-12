import type { GameSystem } from "@/types/gameSystem";

/** Fixed logic step, in seconds (20 updates per second). */
export const STEP = 1 / 20;
/** A frame longer than this (tab in background, debugger pause…) is replayed as a catch-up. */
const MAX_FRAME_DELTA = 1;
/** Step used to replay long absences: systems are gauge based, so a bigger dt stays correct. */
const CATCH_UP_STEP = 1;
/** Longest absence that is credited, in seconds (8 hours). */
export const MAX_CATCH_UP = 8 * 60 * 60;

// Registration order is execution order: production, consumption, then unlocks.
const systems: GameSystem[] = [];

export function registerSystem(system: GameSystem) {
    if (systems.some((s) => s.id === system.id)) return;
    systems.push(system);
}

function tick(deltaTime: number) {
    for (const system of systems) {
        system.update(deltaTime);
    }
}

/**
 * Advances the game by a long duration (offline time, hidden tab).
 * @param seconds The elapsed time, capped at MAX_CATCH_UP
 */
export function catchUp(seconds: number) {
    let remaining = Math.min(Math.max(seconds, 0), MAX_CATCH_UP);
    catchingUp = true;
    try {
        while (remaining > 0) {
            const dt = Math.min(CATCH_UP_STEP, remaining);
            tick(dt);
            remaining -= dt;
        }
    } finally {
        catchingUp = false;
    }
}

let catchingUp = false;

/** True while replaying an absence: systems skip what needs the player (timing, events). */
export function isCatchingUp(): boolean {
    return catchingUp;
}

let accumulator = 0;
let lastTime: number | null = null;
let animationFrameId: number | null = null;

export function startGameLoop() {
    if (animationFrameId !== null) return;
    lastTime = null;
    animationFrameId = requestAnimationFrame(frame);
}

export function stopGameLoop() {
    if (animationFrameId !== null) cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
}

function frame(currentTime: number) {
    const elapsed = lastTime === null ? 0 : (currentTime - lastTime) / 1000;
    lastTime = currentTime;

    if (elapsed > MAX_FRAME_DELTA) {
        catchUp(elapsed);
    } else {
        accumulator += elapsed;
        while (accumulator >= STEP) {
            tick(STEP);
            accumulator -= STEP;
        }
    }

    animationFrameId = requestAnimationFrame(frame);
}
