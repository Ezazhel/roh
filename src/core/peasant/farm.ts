import { getSeed, PLANT_COST, SEEDS } from "@/core/data/seeds";
import { createRng, nextRandom, type Rng } from "@/core/rng";
import type { Modifier } from "@/core/stats";
import type { BlockId } from "@/core/data/blocks";
import { upgradeModifiers, type UpgradeLevels } from "@/core/upgrades";
import { newSoil, soilGrowthTimeFactor, soilYieldBonus, wateringStats, type Soil, type WateringCan } from "./watering";
import { WATERING_BASE } from "@/core/data/watering";
import { eventModifiers, rollNextEventIn, type FarmEvent } from "./events";
import type { Order } from "@/core/orders";
import { GOOD_WINDOW, PERFECT_BONUS, PERFECT_WINDOW, type HarvestTiming } from "@/core/data/timing";
import { addExp, goldenSeedChance, growthTime, harvestYield, newMastery, reachedMilestones, type Mastery } from "./mastery";

export interface Cell {
    seedId: string;
    /** 0 to 1 */
    progress: number;
    grown: boolean;
    /** Seconds since the crop became grown; null when it ripened while the player was away */
    ripeFor?: number | null;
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
    /** The random event happening now (crow, sun, rain) */
    event: FarmEvent | null;
    /** Seconds until the next random event */
    nextEventIn: number;
    /** Village orders in progress */
    orders: Order[];
    nextOrderId: number;
    /** Seconds before an order can be changed */
    orderRerollIn: number;
    /** Rolls for the golden seed, on harvest only (a player action, never per frame) */
    rng: Rng;
}

export interface SeedWallet {
    seeds: number;
}

export function createFarm(size: number): Farm {
    const farm: Farm = {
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
        event: null,
        nextEventIn: 0,
        orders: [],
        nextOrderId: 1,
        orderRerollIn: 0,
        rng: createRng(),
    };
    farm.nextEventIn = rollNextEventIn(farm.rng);
    return farm;
}

export function getMastery(farm: Farm, seedId: string): Mastery {
    return (farm.mastery[seedId] ??= newMastery());
}

/** 0 while mastery is off. */
export function masteryLevel(farm: Farm, seedId: string): number {
    return farm.masteryEnabled ? (farm.mastery[seedId]?.level ?? 0) : 0;
}

/** The milestones reached by every seed (none while mastery is off), the upgrades and the current event. */
export function farmModifiers(farm: Farm): Modifier[] {
    const milestones = SEEDS.flatMap((seed) => reachedMilestones(seed, masteryLevel(farm, seed.id)).flatMap((milestone) => milestone.modifiers));
    return [...milestones, ...upgradeModifiers(farm.upgrades), ...eventModifiers(farm)];
}

/** Indexes of the cells sharing a side with `index` (no diagonals). */
export function neighbours(farm: Farm, index: number): number[] {
    const { size } = farm;
    const row = Math.floor(index / size);
    const column = index % size;
    const result: number[] = [];
    if (row > 0) result.push(index - size);
    if (row < size - 1) result.push(index + size);
    if (column > 0) result.push(index - 1);
    if (column < size - 1) result.push(index + 1);
    return result;
}

/** Bonuses a cell gets from the seeds planted next to it. */
export function neighbourModifiers(farm: Farm, index: number): Modifier[] {
    return neighbours(farm, index).flatMap((other) => {
        const cell = farm.grid[other];
        return (cell && getSeed(cell.seedId)?.neighbourBonus?.modifiers) ?? [];
    });
}

/** Everything that applies to one cell: the farm's modifiers plus its neighbours' bonuses. */
export function cellModifiers(farm: Farm, index: number, base = farmModifiers(farm)): Modifier[] {
    const fromNeighbours = neighbourModifiers(farm, index);
    return fromNeighbours.length ? [...base, ...fromNeighbours] : base;
}

/**
 * The seed the miner finds in this block, if any: the first seed not known yet
 * whose discovery matches the block and depth, and whose chance roll succeeds.
 */
export function rollSeedDiscovery(farm: Pick<Farm, 'unlocked'>, block: BlockId, depth: number, rng: Rng): string | null {
    for (const seed of SEEDS) {
        const discovery = seed.discovery;
        if (!discovery || farm.unlocked.includes(seed.id)) continue;
        if (discovery.block !== block || depth < discovery.minDepth) continue;
        if (nextRandom(rng) < discovery.chance) return seed.id;
    }
    return null;
}

/** The seed joins the farm. @returns false when it was known already */
export function discoverSeed(farm: Farm, seedId: string): boolean {
    if (!getSeed(seedId) || farm.unlocked.includes(seedId)) return false;
    farm.unlocked.push(seedId);
    return true;
}

export interface HarvestResult {
    seedId: string;
    seeds: number;
    /** A golden seed doubled the seeds received */
    golden: boolean;
    timing: HarvestTiming;
}

/** How close to ripening the crop is harvested. Unknown (old save, offline) counts as late. */
export function harvestTiming(cell: Cell): HarvestTiming {
    const ripeFor = cell.ripeFor;
    if (ripeFor === undefined || ripeFor === null) return 'late';
    if (ripeFor <= PERFECT_WINDOW) return 'perfect';
    return ripeFor <= GOOD_WINDOW ? 'good' : 'late';
}

/** Harvests a grown cell: gives seeds (and mastery when it is on), the cell becomes empty. */
export function harvest(farm: Farm, wallet: SeedWallet, index: number): HarvestResult | null {
    const cell = farm.grid[index];
    if (!cell?.grown) return null;
    const seed = getSeed(cell.seedId);
    farm.grid[index] = null;
    if (!seed) return null;
    const modifiers = cellModifiers(farm, index);
    const golden = nextRandom(farm.rng) < goldenSeedChance(modifiers);
    // Wet soil and a perfect timing add their seeds before the golden seed doubles the harvest.
    const timing = harvestTiming(cell);
    const bonus = soilYieldBonus(farm.soil[index], wateringStats(modifiers)) + (timing === 'perfect' ? PERFECT_BONUS : 0);
    const seeds = (harvestYield(seed, masteryLevel(farm, seed.id), modifiers) + bonus) * (golden ? 2 : 1);
    wallet.seeds += seeds;
    farm.harvested += seeds;
    if (farm.masteryEnabled) addExp(getMastery(farm, seed.id), seed);
    return { seedId: seed.id, seeds, golden, timing };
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

/** Seconds the crop of a cell takes to grow from 0 to 1, soil and neighbours included. */
export function cellGrowthTime(farm: Farm, index: number, base = farmModifiers(farm)): number {
    const cell = farm.grid[index];
    const seed = cell && getSeed(cell.seedId);
    if (!seed) return Infinity;
    const modifiers = cellModifiers(farm, index, base);
    return growthTime(seed, modifiers) * soilGrowthTimeFactor(farm.soil[index], wateringStats(modifiers));
}

/**
 * Crops grow; wet soil makes them grow faster. Grown crops count the time since ripening,
 * the part of the step past ripeness included, so a 50 ms step does not eat the perfect window.
 * @param offline Catch-up after an absence: crops ripening now cannot be perfect
 */
export function grow(farm: Farm, deltaTime: number, offline = false) {
    const modifiers = farmModifiers(farm);
    farm.grid.forEach((cell, index) => {
        if (!cell) return;
        if (cell.grown) {
            if (typeof cell.ripeFor === 'number') cell.ripeFor += deltaTime;
            return;
        }
        const time = cellGrowthTime(farm, index, modifiers);
        const progress = cell.progress + deltaTime / time;
        if (progress < 1) {
            cell.progress = progress;
            return;
        }
        cell.progress = 1;
        cell.grown = true;
        cell.ripeFor = offline ? null : (progress - 1) * time;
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
