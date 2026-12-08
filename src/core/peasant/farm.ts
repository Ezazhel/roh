import { getSeed, PLANT_COST } from "@/core/data/seeds";
import { addExp, growthTime, harvestYield, newMastery, type Mastery } from "./mastery";

export interface Cell {
    seedId: string;
    /** 0 to 1 */
    progress: number;
    grown: boolean;
}

export interface Farm {
    /** The grid is size × size */
    size: number;
    grid: (Cell | null)[];
    unlocked: string[];
    mastery: Record<string, Mastery>;
}

export interface SeedWallet {
    seeds: number;
}

/** Share of the active yield produced per mastery level once the peasant is passive. */
export const PASSIVE_RATE_PER_LEVEL = 0.01;

export function createFarm(size: number): Farm {
    return {
        size,
        grid: Array.from({ length: size * size }, () => null),
        unlocked: ['A'],
        mastery: {},
    };
}

export function getMastery(farm: Farm, seedId: string): Mastery {
    return (farm.mastery[seedId] ??= newMastery());
}

export function masteryLevel(farm: Farm, seedId: string): number {
    return farm.mastery[seedId]?.level ?? 0;
}

export function unlockSeed(farm: Farm, wallet: SeedWallet, seedId: string): boolean {
    const seed = getSeed(seedId);
    if (!seed || farm.unlocked.includes(seedId)) return false;
    if (wallet.seeds < seed.unlockCost) return false;
    wallet.seeds -= seed.unlockCost;
    farm.unlocked.push(seedId);
    return true;
}

/**
 * Harvests a grown cell: gives seeds and mastery.
 * @returns The seeds gained, 0 when the cell is not grown
 */
export function harvest(farm: Farm, wallet: SeedWallet, index: number): number {
    const cell = farm.grid[index];
    if (!cell?.grown) return 0;
    const seed = getSeed(cell.seedId);
    farm.grid[index] = null;
    if (!seed) return 0;
    const gained = harvestYield(seed, masteryLevel(farm, seed.id));
    wallet.seeds += gained;
    addExp(getMastery(farm, seed.id), seed);
    return gained;
}

/** Plants on an empty cell, or harvests a grown cell first. */
export function plant(farm: Farm, wallet: SeedWallet, index: number, seedId: string): boolean {
    if (!farm.unlocked.includes(seedId) || !getSeed(seedId)) return false;
    const cell = farm.grid[index];
    if (cell && !cell.grown) return false;
    if (cell?.grown) harvest(farm, wallet, index);
    if (wallet.seeds < PLANT_COST) return false;
    wallet.seeds -= PLANT_COST;
    farm.grid[index] = { seedId, progress: 0, grown: false };
    return true;
}

export function grow(farm: Farm, deltaTime: number) {
    for (const cell of farm.grid) {
        if (!cell || cell.grown) continue;
        const seed = getSeed(cell.seedId);
        if (!seed) continue;
        cell.progress = Math.min(cell.progress + deltaTime / growthTime(seed, masteryLevel(farm, seed.id)), 1);
        if (cell.progress >= 1) cell.grown = true;
    }
}

/**
 * Seeds per second produced by a passive farm: every planted cell yields its net active rate,
 * scaled by PASSIVE_RATE_PER_LEVEL × its mastery level. Mastery does not grow while passive.
 */
export function passiveSeedsPerSecond(farm: Farm): number {
    let total = 0;
    for (const cell of farm.grid) {
        if (!cell) continue;
        const seed = getSeed(cell.seedId);
        if (!seed) continue;
        const level = masteryLevel(farm, seed.id);
        const netPerSecond = (harvestYield(seed, level) - PLANT_COST) / growthTime(seed, level);
        total += netPerSecond * level * PASSIVE_RATE_PER_LEVEL;
    }
    return total;
}
