import { getSeed, PLANT_COST, SEEDS } from "@/core/data/seeds";
import { createRng, nextRandom, type Rng } from "@/core/rng";
import type { Modifier } from "@/core/stats";
import { upgradeModifiers, type UpgradeLevels } from "./upgrades";
import { addExp, goldenSeedChance, growthTime, harvestYield, newMastery, reachedMilestones, type Mastery } from "./mastery";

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
    /** Seeds planted since the start of the dynasty, by seed id: they drive the passive farm */
    planted: Record<string, number>;
    upgrades: UpgradeLevels;
    /** Rolls for the golden seed, on harvest only (a player action, never per frame) */
    rng: Rng;
}

export interface SeedWallet {
    seeds: number;
}

/**
 * Passive seeds per second, per planted seed and per second of its base growth time.
 * Slow seeds count more. 100 A planted (5 s each) give 1 seed every 2 minutes.
 */
export const PASSIVE_RATE = 1 / 60_000;

export function createFarm(size: number): Farm {
    return {
        size,
        grid: Array.from({ length: size * size }, () => null),
        unlocked: ['A'],
        mastery: {},
        planted: {},
        upgrades: {},
        rng: createRng(),
    };
}

export function getMastery(farm: Farm, seedId: string): Mastery {
    return (farm.mastery[seedId] ??= newMastery());
}

export function masteryLevel(farm: Farm, seedId: string): number {
    return farm.mastery[seedId]?.level ?? 0;
}

/** The milestones reached by every seed, plus the upgrades: they apply to every harvest of the farm. */
export function farmModifiers(farm: Farm): Modifier[] {
    const milestones = SEEDS.flatMap((seed) => reachedMilestones(seed, masteryLevel(farm, seed.id)).flatMap((milestone) => milestone.modifiers));
    return [...milestones, ...upgradeModifiers(farm.upgrades)];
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
    /** A golden seed doubled the seeds received */
    golden: boolean;
}

/** Harvests a grown cell: gives seeds and mastery, the cell becomes empty. */
export function harvest(farm: Farm, wallet: SeedWallet, index: number): HarvestResult | null {
    const cell = farm.grid[index];
    if (!cell?.grown) return null;
    const seed = getSeed(cell.seedId);
    farm.grid[index] = null;
    if (!seed) return null;
    const modifiers = farmModifiers(farm);
    const golden = nextRandom(farm.rng) < goldenSeedChance(modifiers);
    const seeds = harvestYield(seed, masteryLevel(farm, seed.id), modifiers) * (golden ? 2 : 1);
    wallet.seeds += seeds;
    addExp(getMastery(farm, seed.id), seed);
    return { seeds, golden };
}

/** Plants on an empty cell only: a grown cell has to be harvested first. */
export function plant(farm: Farm, wallet: SeedWallet, index: number, seedId: string): boolean {
    if (!farm.unlocked.includes(seedId) || !getSeed(seedId)) return false;
    if (farm.grid[index] || wallet.seeds < PLANT_COST) return false;
    wallet.seeds -= PLANT_COST;
    farm.grid[index] = { seedId, progress: 0, grown: false };
    farm.planted[seedId] = (farm.planted[seedId] ?? 0) + 1;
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
 * Seeds per second produced by a passive farm: a small trickle from every seed planted in the
 * dynasty, weighted by its base growth time. It does not depend on the grid or on mastery.
 */
export function passiveSeedsPerSecond(farm: Farm): number {
    let total = 0;
    for (const [seedId, count] of Object.entries(farm.planted)) {
        const seed = getSeed(seedId);
        if (seed) total += count * seed.growthTime * PASSIVE_RATE;
    }
    return total;
}

/**
 * Saves made before the planting counter existed: every harvest needed a planting,
 * so the harvests counted by mastery are a floor for the seeds planted.
 */
export function backfillPlanted(farm: Farm) {
    if (Object.keys(farm.planted).length > 0) return;
    for (const [seedId, mastery] of Object.entries(farm.mastery)) {
        const seed = getSeed(seedId);
        if (!seed) continue;
        let harvests = mastery.exp;
        for (let level = 0; level < mastery.level; level++) harvests += seed.expToNextLevel(level);
        if (harvests > 0) farm.planted[seedId] = harvests;
    }
}
