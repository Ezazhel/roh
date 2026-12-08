import type { SeedDef, SeedMilestone } from "@/core/data/seeds";
import { computeStat } from "@/core/stats";

export interface Mastery {
    level: number;
    exp: number;
}

/** Active harvest bonus per mastery level. */
export const MASTERY_YIELD_BONUS = 0.005;

export function newMastery(): Mastery {
    return { level: 0, exp: 0 };
}

/**
 * Adds harvest experience.
 * @returns true when the seed gained at least one level
 */
export function addExp(mastery: Mastery, seed: SeedDef, amount = 1): boolean {
    const startLevel = mastery.level;
    mastery.exp += amount;
    while (mastery.exp >= seed.expToNextLevel(mastery.level)) {
        mastery.exp -= seed.expToNextLevel(mastery.level);
        mastery.level++;
    }
    return mastery.level > startLevel;
}

export function reachedMilestones(seed: SeedDef, level: number): SeedMilestone[] {
    return seed.milestones.filter((milestone) => milestone.level <= level);
}

export function nextMilestone(seed: SeedDef, level: number): SeedMilestone | undefined {
    return seed.milestones.find((milestone) => milestone.level > level);
}

export function yieldMultiplier(level: number): number {
    return 1 + level * MASTERY_YIELD_BONUS;
}

/** Growth time in seconds, with the milestones reached. */
export function growthTime(seed: SeedDef, level: number): number {
    const modifiers = reachedMilestones(seed, level).flatMap((milestone) => milestone.modifiers);
    return computeStat(seed.growthTime, 'growthTime', modifiers);
}

/** Seeds given by an active harvest: milestones, then the mastery bonus. */
export function harvestYield(seed: SeedDef, level: number): number {
    const modifiers = reachedMilestones(seed, level).flatMap((milestone) => milestone.modifiers);
    return computeStat(seed.harvestYield, 'harvestYield', modifiers) * yieldMultiplier(level);
}
