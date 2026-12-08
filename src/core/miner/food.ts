import type { SeedWallet } from "@/core/peasant/farm";
import type { Modifier } from "@/core/stats";

export interface MealDef {
    id: string;
    name: string;
    /** Seeds eaten */
    cost: number;
    /** Temporary effect */
    buff: Modifier[];
    buffDescription: string;
    /** Every `milestoneEvery` meals of this kind, `milestone` is gained until the dynasty ends. */
    milestoneEvery: number;
    milestone: Modifier[];
    milestoneDescription: string;
}

/** Seconds a meal's buff lasts. */
export const BUFF_DURATION = 5 * 60;
/** Seconds before a stomach slot can take a new meal, counted from the meal. */
export const DIGESTION_TIME = 15 * 60;
/** The miner starts with a single stomach slot: he has to choose what to eat. */
export const BASE_STOMACH_SLOTS = 1;

export const MEALS: MealDef[] = [
    {
        id: 'hearty',
        name: 'Repas copieux',
        cost: 5,
        buff: [{ stat: 'energyMax', mult: 0.2 }],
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
        buffDescription: '+30 % de régénération',
        milestoneEvery: 10,
        milestone: [{ stat: 'energyRegen', mult: 0.05 }],
        milestoneDescription: '+5 % de régénération',
    },
];

export interface StomachSlot {
    /** The meal being digested, null when the slot never held one or is free again */
    mealId: string | null;
    /** Seconds of buff left */
    buffRemaining: number;
    /** Seconds before the slot accepts a meal again */
    digestionRemaining: number;
}

export interface Diet {
    stomach: StomachSlot[];
    /** Meals eaten in this dynasty, by meal id */
    eaten: Record<string, number>;
}

function emptySlot(): StomachSlot {
    return { mealId: null, buffRemaining: 0, digestionRemaining: 0 };
}

export function createDiet(slots = BASE_STOMACH_SLOTS): Diet {
    return { stomach: Array.from({ length: slots }, emptySlot), eaten: {} };
}

export function getMeal(id: string): MealDef | undefined {
    return MEALS.find((meal) => meal.id === id);
}

export function freeSlot(diet: Diet): StomachSlot | undefined {
    return diet.stomach.find((slot) => slot.digestionRemaining <= 0);
}

/** Fills a free stomach slot: the buff starts, and the slot digests until it can eat again. */
export function eat(diet: Diet, wallet: SeedWallet, mealId: string): boolean {
    const meal = getMeal(mealId);
    const slot = freeSlot(diet);
    if (!meal || !slot || wallet.seeds < meal.cost) return false;
    wallet.seeds -= meal.cost;
    diet.eaten[mealId] = (diet.eaten[mealId] ?? 0) + 1;
    slot.mealId = mealId;
    slot.buffRemaining = BUFF_DURATION;
    slot.digestionRemaining = DIGESTION_TIME;
    return true;
}

export function digest(diet: Diet, deltaTime: number) {
    for (const slot of diet.stomach) {
        slot.buffRemaining = Math.max(slot.buffRemaining - deltaTime, 0);
        slot.digestionRemaining = Math.max(slot.digestionRemaining - deltaTime, 0);
        if (slot.digestionRemaining <= 0) slot.mealId = null;
    }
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
    for (const slot of diet.stomach) {
        if (slot.mealId && slot.buffRemaining > 0) modifiers.push(...(getMeal(slot.mealId)?.buff ?? []));
    }
    for (const meal of MEALS) {
        const times = milestonesReached(diet, meal);
        if (times > 0) modifiers.push(...meal.milestone.map((modifier) => scale(modifier, times)));
    }
    return modifiers;
}
