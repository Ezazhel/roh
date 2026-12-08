import type { SeedDef, SeedMilestone } from "@/core/data/seeds";
import { computeStat, type Modifier } from "@/core/stats";

export interface Mastery {
    level: number;
    exp: number;
}

/** Active harvest bonus per mastery level, before milestones. */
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

/**
 * @param level Mastery level of the harvested seed
 * @param modifiers Farm modifiers (milestones of every seed)
 */
export function yieldMultiplier(level: number, modifiers: readonly Modifier[] = []): number {
    return 1 + level * computeStat(MASTERY_YIELD_BONUS, 'masteryYieldBonus', modifiers);
}

/** Growth time in seconds. */
export function growthTime(seed: SeedDef, modifiers: readonly Modifier[] = []): number {
    return computeStat(seed.growthTime, 'growthTime', modifiers);
}

/** Seeds given by an active harvest, without the double harvest. */
export function harvestYield(seed: SeedDef, level: number, modifiers: readonly Modifier[] = []): number {
    return computeStat(seed.harvestYield, 'harvestYield', modifiers) * yieldMultiplier(level, modifiers);
}

export function doubleHarvestChance(modifiers: readonly Modifier[] = []): number {
    return Math.min(computeStat(0, 'doubleHarvestChance', modifiers), 1);
}
