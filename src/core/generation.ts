import type { Farm } from "./peasant/farm";
import type { ResourceId, Wallet } from "./data/resources";

export type JobId = 'peasant' | 'miner' | 'blacksmith';

export interface Dynasty {
    generation: number;
    /** Jobs taken in this dynasty, in order; the last one is active, the others are passive. */
    path: JobId[];
}

/** What each job must gather before handing over, and who takes over. */
export const HAND_OVER: Partial<Record<JobId, { resource: ResourceId, amount: number, next: JobId }>> = {
    peasant: { resource: 'seeds', amount: 100, next: 'miner' },
    miner: { resource: 'copper', amount: 5, next: 'blacksmith' },
};

/** Seeds needed before the peasant can hand over to the next generation. */
export const GENERATION_THRESHOLD = HAND_OVER.peasant!.amount;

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

/** The active job's hand-over goal; none for the last job. */
export function handOverGoal(dynasty: Dynasty) {
    return HAND_OVER[activeJob(dynasty)];
}

export function canAdvance(dynasty: Dynasty, wallet: Partial<Wallet>): boolean {
    const goal = handOverGoal(dynasty);
    return !!goal && (wallet[goal.resource] ?? 0) >= goal.amount;
}

/**
 * The child takes over the next job; the previous one rests and produces nothing.
 * Peasant → miner: the seeds in hand are replaced by the inheritance.
 * Miner → blacksmith: everything is kept, the copper is for the forge.
 */
export function advanceGeneration(dynasty: Dynasty, wallet: Partial<Wallet>, farm: Farm): boolean {
    const goal = handOverGoal(dynasty);
    if (!goal || !canAdvance(dynasty, wallet)) return false;
    if (activeJob(dynasty) === 'peasant') wallet.seeds = inheritedSeeds(farm);
    dynasty.path.push(goal.next);
    dynasty.generation++;
    return true;
}
