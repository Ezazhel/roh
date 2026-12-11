import type { Farm, SeedWallet } from "./peasant/farm";

export type JobId = 'peasant' | 'miner';

export interface Dynasty {
    generation: number;
    /** Jobs taken in this dynasty, in order; the last one is active, the others are passive. */
    path: JobId[];
}

/** Seeds needed before the peasant can hand over to the next generation. */
export const GENERATION_THRESHOLD = 100;

/** Share of the seeds harvested by the peasant that the next generation starts with. 0 for a full reset. */
export const INHERITANCE_RATE = 0.01;

/** Seeds the next generation inherits: 1 % of everything the peasant harvested. */
export function inheritedSeeds(farm: Farm): number {
    return farm.harvested * INHERITANCE_RATE;
}

export function createDynasty(): Dynasty {
    return { generation: 1, path: ['peasant'] };
}

export function activeJob(dynasty: Dynasty): JobId {
    return dynasty.path[dynasty.path.length - 1] ?? 'peasant';
}

export function isUnlocked(dynasty: Dynasty, job: JobId): boolean {
    return dynasty.path.includes(job);
}

export function canAdvance(dynasty: Dynasty, wallet: SeedWallet): boolean {
    return activeJob(dynasty) === 'peasant' && wallet.seeds >= GENERATION_THRESHOLD;
}

/**
 * The child takes over as a miner; the farm rests, it produces nothing.
 * The seeds in hand are replaced by the inheritance.
 */
export function advanceGeneration(dynasty: Dynasty, wallet: SeedWallet, farm: Farm): boolean {
    if (!canAdvance(dynasty, wallet)) return false;
    wallet.seeds = inheritedSeeds(farm);
    dynasty.path.push('miner');
    dynasty.generation++;
    return true;
}
