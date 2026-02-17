import type { GameSystem } from "@/types/gameSystem";

const systems: Set<GameSystem> = new Set();

export function registerSystem(system: GameSystem) {
    systems.add(system);
}

export function unregisterSystem(system: GameSystem) {
    systems.delete(system);
}

let total_time = 0;
let last_time = 0;
let animationFrameId: number | null = null;

export function startGameLoop() {
    animationFrameId = requestAnimationFrame(update);
}

export function stopGameLoop() {
    if(animationFrameId) {
        cancelAnimationFrame(animationFrameId);
    }
}

function update(current_time: number) {
    if(last_time === 0) last_time = current_time;
    const deltaTime = (current_time - last_time) / 1000; //convert to seconds
    total_time += deltaTime;
    last_time = current_time;

    for (const system of systems) {
        system.update(deltaTime);
    }

    requestAnimationFrame(update);
}