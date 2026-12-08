import { getSeed, PLANT_COST, SEEDS } from "@/core/data/seeds";
import { createRng, nextRandom, type Rng } from "@/core/rng";
import type { Modifier } from "@/core/stats";
import { addExp, doubleHarvestChance, growthTime, harvestYield, newMastery, reachedMilestones, type Mastery } from "./mastery";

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
    /** Rolls for the double harvest, on harvest only (a player action, never per frame) */
    rng: Rng;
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
        rng: createRng(),
    };
}

export function getMastery(farm: Farm, seedId: string): Mastery {
    return (farm.mastery[seedId] ??= newMastery());
}

export function masteryLevel(farm: Farm, seedId: string): number {
    return farm.mastery[seedId]?.level ?? 0;
}

/** The milestones reached by every seed: they apply to every harvest of the farm. */
export function farmModifiers(farm: Farm): Modifier[] {
    return SEEDS.flatMap((seed) => reachedMilestones(seed, masteryLevel(farm, seed.id)).flatMap((milestone) => milestone.modifiers));
}

export function unlockSeed(farm: Farm, wallet: SeedWallet, seedId: string): boolean {
    const seed = getSeed(seedId);
    if (!seed || farm.unlocked.includes(seedId)) return false;
    if (wallet.seeds < seed.unlockCost) return false;
    wallet.seeds -= seed.unlockCost;
    farm.unlocked.push(seedId);
    return true;
}

export interface HarvestResult {
    seeds: number;
    doubled: boolean;
}

/** Harvests a grown cell: gives seeds and mastery, the cell becomes empty. */
export function harvest(farm: Farm, wallet: SeedWallet, index: number): HarvestResult | null {
    const cell = farm.grid[index];
    if (!cell?.grown) return null;
    const seed = getSeed(cell.seedId);
    farm.grid[index] = null;
    if (!seed) return null;
    const modifiers = farmModifiers(farm);
    const doubled = nextRandom(farm.rng) < doubleHarvestChance(modifiers);
    const seeds = harvestYield(seed, masteryLevel(farm, seed.id), modifiers) * (doubled ? 2 : 1);
    wallet.seeds += seeds;
    addExp(getMastery(farm, seed.id), seed);
    return { seeds, doubled };
}

/** Plants on an empty cell only: a grown cell has to be harvested first. */
export function plant(farm: Farm, wallet: SeedWallet, index: number, seedId: string): boolean {
    if (!farm.unlocked.includes(seedId) || !getSeed(seedId)) return false;
    if (farm.grid[index] || wallet.seeds < PLANT_COST) return false;
    wallet.seeds -= PLANT_COST;
    farm.grid[index] = { seedId, progress: 0, grown: false };
    return true;
}

export function grow(farm: Farm, deltaTime: number) {
    const modifiers = farmModifiers(farm);
    for (const cell of farm.grid) {
        if (!cell || cell.grown) continue;
        const seed = getSeed(cell.seedId);
        if (!seed) continue;
        cell.progress = Math.min(cell.progress + deltaTime / growthTime(seed, modifiers), 1);
        if (cell.progress >= 1) cell.grown = true;
    }
}

/**
 * Seeds per second produced by a passive farm: every planted cell yields its net active rate,
 * scaled by PASSIVE_RATE_PER_LEVEL × its mastery level. Mastery does not grow while passive.
 */
export function passiveSeedsPerSecond(farm: Farm): number {
    const modifiers = farmModifiers(farm);
    const expectedDouble = 1 + doubleHarvestChance(modifiers);
    let total = 0;
    for (const cell of farm.grid) {
        if (!cell) continue;
        const seed = getSeed(cell.seedId);
        if (!seed) continue;
        const level = masteryLevel(farm, seed.id);
        const netPerSecond = (harvestYield(seed, level, modifiers) * expectedDouble - PLANT_COST) / growthTime(seed, modifiers);
        total += netPerSecond * level * PASSIVE_RATE_PER_LEVEL;
    }
    return total;
}
