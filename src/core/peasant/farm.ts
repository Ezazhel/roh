import { getSeed, PLANT_COST, SEEDS } from "@/core/data/seeds";
import { createRng, nextRandom, type Rng } from "@/core/rng";
import type { Modifier } from "@/core/stats";
import { upgradeModifiers, type UpgradeLevels } from "./upgrades";
import { newSoil, soilGrowthTimeFactor, soilYieldBonus, wateringStats, type Soil, type WateringCan } from "./watering";
import { WATERING_BASE } from "@/core/data/watering";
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
    /**
     * Off during the first loop: no exp, no levels, no milestones. The meta layer (after the
     * first full run) turns it on, and should clear `mastery` then so it starts from 0.
     */
    masteryEnabled: boolean;
    mastery: Record<string, Mastery>;
    /** Seeds planted since the start of the dynasty, by seed id */
    planted: Record<string, number>;
    /** Seeds harvested by this generation's peasant, golden seeds included: they make the inheritance */
    harvested: number;
    upgrades: UpgradeLevels;
    /** Upgrades with requirements that have been shown; they stay shown */
    revealedUpgrades: string[];
    /** The ground of each cell, parallel to grid */
    soil: Soil[];
    wateringCan: WateringCan;
    /** Rolls for the golden seed, on harvest only (a player action, never per frame) */
    rng: Rng;
}

export interface SeedWallet {
    seeds: number;
}

export function createFarm(size: number): Farm {
    return {
        size,
        grid: Array.from({ length: size * size }, () => null),
        unlocked: ['A'],
        masteryEnabled: false,
        mastery: {},
        planted: {},
        harvested: 0,
        upgrades: {},
        revealedUpgrades: [],
        soil: Array.from({ length: size * size }, newSoil),
        wateringCan: { owned: false, water: WATERING_BASE.waterCanMax },
        rng: createRng(),
    };
}

export function getMastery(farm: Farm, seedId: string): Mastery {
    return (farm.mastery[seedId] ??= newMastery());
}

/** 0 while mastery is off. */
export function masteryLevel(farm: Farm, seedId: string): number {
    return farm.masteryEnabled ? (farm.mastery[seedId]?.level ?? 0) : 0;
}

/** The milestones reached by every seed (none while mastery is off), plus the upgrades. */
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

/** Harvests a grown cell: gives seeds (and mastery when it is on), the cell becomes empty. */
export function harvest(farm: Farm, wallet: SeedWallet, index: number): HarvestResult | null {
    const cell = farm.grid[index];
    if (!cell?.grown) return null;
    const seed = getSeed(cell.seedId);
    farm.grid[index] = null;
    if (!seed) return null;
    const modifiers = farmModifiers(farm);
    const golden = nextRandom(farm.rng) < goldenSeedChance(modifiers);
    // Wet soil adds its seeds before the golden seed doubles the harvest.
    const soilBonus = soilYieldBonus(farm.soil[index], wateringStats(modifiers));
    const seeds = (harvestYield(seed, masteryLevel(farm, seed.id), modifiers) + soilBonus) * (golden ? 2 : 1);
    wallet.seeds += seeds;
    farm.harvested += seeds;
    if (farm.masteryEnabled) addExp(getMastery(farm, seed.id), seed);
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

/** Crops grow; wet soil makes them grow faster. */
export function grow(farm: Farm, deltaTime: number) {
    const modifiers = farmModifiers(farm);
    const stats = wateringStats(modifiers);
    farm.grid.forEach((cell, index) => {
        if (!cell || cell.grown) return;
        const seed = getSeed(cell.seedId);
        if (!seed) return;
        const time = growthTime(seed, modifiers) * soilGrowthTimeFactor(farm.soil[index], stats);
        cell.progress = Math.min(cell.progress + deltaTime / time, 1);
        if (cell.progress >= 1) cell.grown = true;
    });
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
