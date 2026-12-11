import type { FarmStat } from "./seeds";
import type { Modifier } from "@/core/stats";
import { formatAmount, formatPercent as percent } from "@/utils/format";
import { WATERING_BASE } from "./watering";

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

/** Seconds a full soil takes to dry when it loses `reduction` less wetness per second. */
const dryingSeconds = (reduction: number) => WATERING_BASE.soilWaterMax / (WATERING_BASE.soilDryRate * (1 - reduction));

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
        maxLevel: 5,
        // ×4 per level: a short, steep upgrade; watering is the main way to speed crops up.
        cost: (level) => 25 * 4 ** level,
        modifiers: (level) => [{ stat: 'growthTime', mult: -0.05 * level }],
        effect: (level) => `-${percent(0.05 * level)} de temps de pousse`,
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
    {
        id: 'canRefill',
        name: 'Remplissage',
        cost: (level) => Math.round(10 * COST_RATE ** level),
        modifiers: (level) => [{ stat: 'waterCanRefill', flat: 0.05 * level }],
        effect: (level) => `+${formatAmount(0.05 * level)} d'eau par remplissage`,
    },
    {
        id: 'wetSoil',
        name: 'Terre humide',
        maxLevel: 5,
        cost: (level) => Math.round(20 * COST_RATE ** level),
        modifiers: (level) => [{ stat: 'soilDryRate', mult: -0.1 * level }],
        effect: (level) => `La terre sèche ${percent(0.1 * level)} moins vite (${formatAmount(dryingSeconds(0.1 * level))} s)`,
    },
];

export function getUpgrade(id: string): UpgradeDef | undefined {
    return UPGRADES.find((upgrade) => upgrade.id === id);
}
