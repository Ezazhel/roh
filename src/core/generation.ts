import type { SeedWallet } from "./peasant/farm";

export type JobId = 'peasant' | 'miner';

export interface Dynasty {
    generation: number;
    /** Jobs taken in this dynasty, in order; the last one is active, the others are passive. */
    path: JobId[];
}

/** Seeds needed before the peasant can hand over to the next generation. */
export const GENERATION_THRESHOLD = 100;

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

/** The child takes over as a miner; the peasant becomes passive. Seeds are kept. */
export function advanceGeneration(dynasty: Dynasty, wallet: SeedWallet): boolean {
    if (!canAdvance(dynasty, wallet)) return false;
    dynasty.path.push('miner');
    dynasty.generation++;
    return true;
}
