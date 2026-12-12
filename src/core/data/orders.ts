/** What an order pays. Materials and automation will join this union. */
export type OrderReward = { seeds: number };

/** A dedicated goal, set by the game rather than rolled (none yet). */
export interface OrderTemplate {
    seedId: string;
    amount: number;
    reward: OrderReward;
}

/** Orders the village asks for at the same time. */
export const ORDER_SLOTS = 1;
/** Harvests asked per seed, rolled in this range. */
export const ORDER_AMOUNTS: Record<string, readonly [number, number]> = {
    A: [5, 15],
    B: [3, 8],
};
/** Reward: this many times the seeds the harvests would give at base yield. */
export const ORDER_REWARD_FACTOR = 1.5;
/** Seconds before an order can be changed again. */
export const REROLL_COOLDOWN = 60;
/** Dedicated goals, given before random ones once their conditions exist. */
export const FIXED_ORDERS: OrderTemplate[] = [];
