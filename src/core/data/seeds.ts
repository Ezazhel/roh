import type { Modifier } from "@/core/stats";
import type { WateringStat } from "./watering";

/** Farm stats that milestones and upgrades change. Milestones apply to every harvest, not only their seed. */
export type FarmStat = 'growthTime' | 'harvestYield' | 'goldenSeedChance' | 'masteryYieldBonus' | WateringStat;

export interface SeedMilestone {
    level: number;
    modifiers: (Modifier & { stat: FarmStat })[];
    description: string;
}

export interface SeedDef {
    id: string;
    name: string;
    tier: number;
    /** Seconds from planting to harvest */
    growthTime: number;
    /** Seeds given back by a harvest, before mastery */
    harvestYield: number;
    /** One-time cost to unlock the seed; 0 means unlocked from the start */
    unlockCost: number;
    /** Harvests needed to go from `level` to `level + 1` */
    expToNextLevel: (level: number) => number;
    milestones: SeedMilestone[];
    /** Given to the orthogonal neighbours while this seed is planted (growing or grown) */
    neighbourBonus?: { modifiers: (Modifier & { stat: FarmStat })[], description: string };
}

/** Planting costs the same for every seed. */
export const PLANT_COST = 1;

export const SEEDS: SeedDef[] = [
    {
        id: 'A',
        name: 'A',
        tier: 1,
        growthTime: 15,
        harvestYield: 2,
        unlockCost: 0,
        expToNextLevel: (level) => (level + 1) * 5,
        milestones: [
            { level: 5, modifiers: [{ stat: 'growthTime', mult: -0.1 }], description: '-10 % de temps de pousse' },
            { level: 10, modifiers: [{ stat: 'goldenSeedChance', flat: 0.05 }], description: '+5 % de chance de graine dorée' },
        ],
    },
    {
        id: 'B',
        name: 'B',
        tier: 2,
        growthTime: 30,
        harvestYield: 5,
        unlockCost: 50,
        expToNextLevel: (level) => (level + 1) * 4,
        milestones: [
            { level: 5, modifiers: [{ stat: 'harvestYield', flat: 1 }], description: '+1 graine par récolte' },
            { level: 10, modifiers: [{ stat: 'masteryYieldBonus', flat: 0.005 }], description: '+0,5 % de rendement par niveau de maîtrise' },
        ],
        neighbourBonus: { modifiers: [{ stat: 'growthTime', mult: -0.1 }], description: '-10 % de temps de pousse' },
    },
];

export function getSeed(id: string): SeedDef | undefined {
    return SEEDS.find((seed) => seed.id === id);
}
