/** Seeded random generator kept in the state, so a save reloads the same sequence. */
export interface Rng {
    seed: number;
}

export function createRng(seed = Math.floor(Math.random() * 2 ** 32)): Rng {
    return { seed: seed >>> 0 };
}

/** Mulberry32. @returns A number in [0, 1) */
export function nextRandom(rng: Rng): number {
    rng.seed = (rng.seed + 0x6d2b79f5) >>> 0;
    let t = rng.seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
