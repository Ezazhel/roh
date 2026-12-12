import { nextRandom, type Rng } from "./rng";

/** Picks one entry, each as likely as its weight. Entries of weight 0 never come out. */
export function weightedPick<T extends { weight: number }>(entries: readonly T[], rng: Rng): T | undefined {
    const total = entries.reduce((sum, entry) => sum + Math.max(entry.weight, 0), 0);
    if (total <= 0) return undefined;
    let roll = nextRandom(rng) * total;
    for (const entry of entries) {
        roll -= Math.max(entry.weight, 0);
        if (roll < 0) return entry;
    }
    return entries[entries.length - 1];
}

/** A whole number in [min, max], both included. */
export function randomInt(min: number, max: number, rng: Rng): number {
    return min + Math.floor(nextRandom(rng) * (max - min + 1));
}
