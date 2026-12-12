import type { FarmStat } from "./seeds";
import type { Modifier } from "@/core/stats";
import { formatAmount, formatPercent as percent } from "@/utils/format";
import { WATERING_BASE } from "./watering";
import type { EquipmentId } from "@/core/bus";
import type { ResourceId } from "./resources";

/** Another upgrade bought up to a level, or a piece of equipment owned. More kinds can join. */
/** Stats upgrades can change; the miner's join with his upgrades. */
export type UpgradeStat = FarmStat;

export type UpgradeRequirement =
    | { upgrade: string, level: number }
    | { equipment: EquipmentId };

export interface UpgradeDef {
    id: string;
    name: string;
    /** What the upgrade is paid with */
    currency: ResourceId;
    /** Hidden until every requirement is met; once revealed it stays visible. */
    requires?: UpgradeRequirement[];
    /** undefined: no maximum */
    maxLevel?: number;
    /** Currency to go from `level` to `level + 1` */
    cost: (level: number) => number;
    /** Modifiers given at `level` (0 gives none) */
    modifiers: (level: number) => (Modifier & { stat: UpgradeStat })[];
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

export const FARM_UPGRADES: UpgradeDef[] = [
    {
        id: 'seedYield',
        name: 'Gain de graines',
        currency: 'seeds',
        cost: (level) => Math.round(5 * COST_RATE ** level),
        modifiers: (level) => [{ stat: 'harvestYield', mult: 0.05 * level }],
        effect: (level) => `+${percent(0.05 * level)} de graines par récolte`,
    },
    {
        id: 'baseYield',
        name: 'Semences vigoureuses',
        currency: 'seeds',
        requires: [{ upgrade: 'seedYield', level: 5 }],
        maxLevel: 5,
        // +1 base seed is +50 % on an A harvest: priced well above Gain de graines.
        cost: (level) => 50 * 2 ** level,
        modifiers: (level) => [{ stat: 'harvestYield', flat: level }],
        effect: (level) => `+${level} graine${level > 1 ? 's' : ''} de base par récolte`,
    },
    {
        id: 'growthSpeed',
        name: 'Pousse rapide',
        currency: 'seeds',
        maxLevel: 5,
        // ×4 per level: a short, steep upgrade; watering is the main way to speed crops up.
        cost: (level) => 25 * 4 ** level,
        modifiers: (level) => [{ stat: 'growthTime', mult: -0.05 * level }],
        effect: (level) => `-${percent(0.05 * level)} de temps de pousse`,
    },
    {
        id: 'goldenSeed',
        name: 'Graine dorée',
        currency: 'seeds',
        maxLevel: 10,
        // ×10 per level: a long-term goal, meant to be reached with prestige.
        cost: (level) => 100 * 10 ** level,
        modifiers: (level) => [{ stat: 'goldenSeedChance', flat: 0.005 * level }],
        effect: (level) => `${percent(0.005 * level)} de chance de graine dorée (récolte doublée)`,
    },
    {
        id: 'canRefill',
        name: 'Remplissage',
        currency: 'seeds',
        requires: [{ equipment: 'wateringCan' }],
        cost: (level) => Math.round(10 * COST_RATE ** level),
        modifiers: (level) => [{ stat: 'waterCanRefill', flat: 0.05 * level }],
        effect: (level) => `+${formatAmount(0.05 * level)} d'eau par remplissage`,
    },
    {
        id: 'wetSoil',
        name: 'Terre humide',
        currency: 'seeds',
        requires: [{ equipment: 'wateringCan' }],
        maxLevel: 5,
        cost: (level) => Math.round(20 * COST_RATE ** level),
        modifiers: (level) => [{ stat: 'soilDryRate', mult: -0.1 * level }],
        effect: (level) => `La terre sèche ${percent(0.1 * level)} moins vite (${formatAmount(dryingSeconds(0.1 * level))} s)`,
    },
];

export const MINER_UPGRADES: UpgradeDef[] = [];

/** Every upgrade; ids are unique across jobs. */
export const UPGRADES: UpgradeDef[] = [...FARM_UPGRADES, ...MINER_UPGRADES];

export function getUpgrade(id: string): UpgradeDef | undefined {
    return UPGRADES.find((upgrade) => upgrade.id === id);
}
