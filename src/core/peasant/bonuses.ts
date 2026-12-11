import type { FarmStat } from "@/core/data/seeds";
import { sumModifiers, type Modifier, type StatTotal } from "@/core/stats";
import { formatAmount, formatPercent } from "@/utils/format";

/** How each farm stat reads once all its sources are added up, in display order. */
const DESCRIPTIONS: { stat: FarmStat, describe: (total: StatTotal) => string[] }[] = [
    {
        stat: 'harvestYield',
        describe: ({ flat, mult }) => [
            ...(flat ? [`+${formatAmount(flat)} graine${flat > 1 ? 's' : ''} par récolte`] : []),
            ...(mult ? [`+${formatPercent(mult)} de graines par récolte`] : []),
        ],
    },
    {
        stat: 'masteryYieldBonus',
        describe: ({ flat }) => (flat ? [`+${formatPercent(flat)} de rendement par niveau de maîtrise`] : []),
    },
    {
        stat: 'growthTime',
        describe: ({ mult }) => (mult ? [`${formatPercent(mult)} de temps de pousse`] : []),
    },
    {
        stat: 'wetSoilGrowthTime',
        describe: ({ flat }) => (flat ? [`-${formatPercent(flat)} de temps de pousse sur terre mouillée`] : []),
    },
    {
        stat: 'wetSoilYield',
        describe: ({ flat }) => (flat ? [`+${formatAmount(flat)} graine${flat > 1 ? 's' : ''} par récolte sur terre mouillée`] : []),
    },
    {
        stat: 'soilDryRate',
        describe: ({ mult }) => (mult ? [`${formatPercent(mult)} d'assèchement de la terre`] : []),
    },
    {
        stat: 'waterCanRefill',
        describe: ({ flat }) => (flat ? [`+${formatAmount(flat)} d'eau par remplissage`] : []),
    },
    {
        stat: 'waterCanMax',
        describe: ({ flat }) => (flat ? [`+${formatAmount(flat)} de capacité d'arrosoir`] : []),
    },
    {
        stat: 'waterCanConsumption',
        describe: ({ mult }) => (mult ? [`${formatPercent(mult)} d'eau consommée`] : []),
    },
    {
        stat: 'goldenSeedChance',
        describe: ({ flat }) => (flat ? [`${formatPercent(flat)} de chance de graine dorée`] : []),
    },
];

/**
 * The farm's bonuses, one line per effect, every source (milestones, upgrades…) added up.
 * @example ["+1 graine par récolte", "-18,2 % de temps de pousse"]
 */
export function farmBonusLines(modifiers: readonly Modifier[]): string[] {
    const totals = sumModifiers(modifiers);
    return DESCRIPTIONS.flatMap(({ stat, describe }) => (totals[stat] ? describe(totals[stat]) : []));
}
