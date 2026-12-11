import type { FarmStat } from "./seeds";
import type { Modifier } from "@/core/stats";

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

const percent = (value: number) => `${(Math.round(value * 1000) / 10).toLocaleString('fr-FR')} %`;

/** Growth time is divided by (1 + 10 % × level): each level helps a bit less than the one before. */
const growthReduction = (level: number) => 1 - 1 / (1 + 0.1 * level);

export const UPGRADES: UpgradeDef[] = [
    {
        id: 'seedYield',
        name: 'Gain de graines',
        cost: (level) => Math.round(20 * 1.6 ** level),
        modifiers: (level) => [{ stat: 'harvestYield', mult: 0.05 * level }],
        effect: (level) => `+${percent(0.05 * level)} de graines par récolte`,
    },
    {
        id: 'growthSpeed',
        name: 'Pousse rapide',
        cost: (level) => Math.round(30 * 1.7 ** level),
        modifiers: (level) => [{ stat: 'growthTime', mult: -growthReduction(level) }],
        effect: (level) => `-${percent(growthReduction(level))} de temps de pousse`,
    },
    {
        id: 'goldenSeed',
        name: 'Graine dorée',
        maxLevel: 10,
        cost: (level) => Math.round(40 * 1.8 ** level),
        modifiers: (level) => [{ stat: 'goldenSeedChance', flat: 0.005 * level }],
        effect: (level) => `${percent(0.005 * level)} de chance de graine dorée (récolte doublée)`,
    },
];

export function getUpgrade(id: string): UpgradeDef | undefined {
    return UPGRADES.find((upgrade) => upgrade.id === id);
}
