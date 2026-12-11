import type { FarmStat } from "./seeds";
import type { Modifier } from "@/core/stats";
import { formatPercent as percent } from "@/utils/format";

export interface UpgradeDef {
    id: string;
    name: string;
    /** undefined: no maximum */
    maxLevel?: number;
    /** Seeds to go from `level` to `level + 1` */
    cost: (level: number) => number;
    /** Modifiers given at `level` (0 gives none) */
    modifiers: (level: number) => (Modifier & { stat: FarmStat })[];
    /** Effect at `level`, for the interface */
    effect: (level: number) => string;
}


/**
 * Costs follow base × rate^level (exponential), while effects grow linearly with the level:
 * each level takes longer to pay back. See "The Math of Idle Games, Part I" (Kongregate).
 * 1.15 instead of AdVenture Capitalist's 1.07: this economy makes far fewer purchases,
 * and at 1.07 the yield upgrade would reach +100 % for about 200 seeds.
 */
const COST_RATE = 1.15;

/** Growth time is divided by (1 + 10 % × level): each level helps a bit less than the one before. */
const growthReduction = (level: number) => 1 - 1 / (1 + 0.1 * level);

export const UPGRADES: UpgradeDef[] = [
    {
        id: 'seedYield',
        name: 'Gain de graines',
        cost: (level) => Math.round(5 * COST_RATE ** level),
        modifiers: (level) => [{ stat: 'harvestYield', mult: 0.05 * level }],
        effect: (level) => `+${percent(0.05 * level)} de graines par récolte`,
    },
    {
        id: 'growthSpeed',
        name: 'Pousse rapide',
        // Same rate as the yield upgrade: speed is worth more as yield grows (seeds/s = yield × speed)
        // and it also speeds up mastery and the planted count of the passive farm.
        cost: (level) => Math.round(25 * COST_RATE ** level),
        modifiers: (level) => [{ stat: 'growthTime', mult: -growthReduction(level) }],
        effect: (level) => `-${percent(growthReduction(level))} de temps de pousse`,
    },
    {
        id: 'goldenSeed',
        name: 'Graine dorée',
        maxLevel: 10,
        // ×10 per level: a long-term goal, meant to be reached with prestige.
        cost: (level) => 100 * 10 ** level,
        modifiers: (level) => [{ stat: 'goldenSeedChance', flat: 0.005 * level }],
        effect: (level) => `${percent(0.005 * level)} de chance de graine dorée (récolte doublée)`,
    },
];

export function getUpgrade(id: string): UpgradeDef | undefined {
    return UPGRADES.find((upgrade) => upgrade.id === id);
}
