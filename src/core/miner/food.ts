import type { SeedWallet } from "@/core/peasant/farm";
import type { Modifier } from "@/core/stats";

export interface MealDef {
    id: string;
    name: string;
    /** Seeds eaten */
    cost: number;
    /** Temporary effect */
    buff: Modifier[];
    /** Seconds */
    duration: number;
    buffDescription: string;
    /** Every `milestoneEvery` meals of this kind, `milestone` is gained until the dynasty ends. */
    milestoneEvery: number;
    milestone: Modifier[];
    milestoneDescription: string;
}

export const MEALS: MealDef[] = [
    {
        id: 'hearty',
        name: 'Repas copieux',
        cost: 5,
        buff: [{ stat: 'energyMax', mult: 0.2 }],
        duration: 120,
        buffDescription: '+20 % d\'énergie max',
        milestoneEvery: 10,
        milestone: [{ stat: 'energyMax', flat: 2 }],
        milestoneDescription: '+2 d\'énergie max',
    },
    {
        id: 'quick',
        name: 'Repas rapide',
        cost: 5,
        buff: [{ stat: 'energyRegen', mult: 0.3 }],
        duration: 120,
        buffDescription: '+30 % de régénération',
        milestoneEvery: 10,
        milestone: [{ stat: 'energyRegen', mult: 0.05 }],
        milestoneDescription: '+5 % de régénération',
    },
];

export interface Buff {
    mealId: string;
    /** Seconds left */
    remaining: number;
}

export interface Diet {
    buffs: Buff[];
    /** Meals eaten in this dynasty, by meal id */
    eaten: Record<string, number>;
}

export function createDiet(): Diet {
    return { buffs: [], eaten: {} };
}

export function getMeal(id: string): MealDef | undefined {
    return MEALS.find((meal) => meal.id === id);
}

/** Eating again refreshes the buff instead of stacking it. */
export function eat(diet: Diet, wallet: SeedWallet, mealId: string): boolean {
    const meal = getMeal(mealId);
    if (!meal || wallet.seeds < meal.cost) return false;
    wallet.seeds -= meal.cost;
    diet.eaten[mealId] = (diet.eaten[mealId] ?? 0) + 1;
    const buff = diet.buffs.find((b) => b.mealId === mealId);
    if (buff) buff.remaining = meal.duration;
    else diet.buffs.push({ mealId, remaining: meal.duration });
    return true;
}

export function tickBuffs(diet: Diet, deltaTime: number) {
    for (const buff of diet.buffs) buff.remaining -= deltaTime;
    diet.buffs = diet.buffs.filter((buff) => buff.remaining > 0);
}

export function milestonesReached(diet: Diet, meal: MealDef): number {
    return Math.floor((diet.eaten[meal.id] ?? 0) / meal.milestoneEvery);
}

function scale(modifier: Modifier, times: number): Modifier {
    return {
        stat: modifier.stat,
        flat: (modifier.flat ?? 0) * times,
        mult: (modifier.mult ?? 0) * times,
    };
}

/** Active buffs plus the dynasty bonuses of the meal milestones. */
export function dietModifiers(diet: Diet): Modifier[] {
    const modifiers: Modifier[] = [];
    for (const buff of diet.buffs) {
        modifiers.push(...(getMeal(buff.mealId)?.buff ?? []));
    }
    for (const meal of MEALS) {
        const times = milestonesReached(diet, meal);
        if (times > 0) modifiers.push(...meal.milestone.map((modifier) => scale(modifier, times)));
    }
    return modifiers;
}
