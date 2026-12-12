import type { BlockId } from "./blocks";
import type { OrderReward, OrderTarget } from "@/core/orders";

/** Seconds before an order can be changed again. */
export const REROLL_COOLDOWN = 60;

// Farm orders: a random unlocked seed.

/** Harvests asked per seed, rolled in this range. */
export const ORDER_AMOUNTS: Record<string, readonly [number, number]> = {
    A: [5, 15],
    B: [3, 8],
};
/** Reward: this many times the seeds the harvests would give at base yield. */
export const ORDER_REWARD_FACTOR = 1.5;

// Miner quests: picked from a weighted list.

export interface QuestTemplate {
    weight: number;
    target: OrderTarget;
    amount: readonly [number, number];
    reward: (amount: number) => OrderReward;
}

/** Seeds for breaking blocks: 1,5 seed per hp. */
const seedsFor = (block: BlockId, hp: number) => (amount: number): OrderReward =>
    ({ resource: 'seeds', amount: Math.ceil(amount * hp * ORDER_REWARD_FACTOR) });

/** Most quests pay seeds (the miner eats them); a rare one pays copper. */
export const MINER_QUESTS: QuestTemplate[] = [
    { weight: 40, target: { kind: 'mine', block: 'dirt' }, amount: [10, 25], reward: seedsFor('dirt', 1) },
    { weight: 30, target: { kind: 'mine', block: 'rock' }, amount: [5, 12], reward: seedsFor('rock', 3) },
    { weight: 15, target: { kind: 'mine', block: 'hardRock' }, amount: [2, 5], reward: seedsFor('hardRock', 6) },
    { weight: 10, target: { kind: 'depth' }, amount: [10, 10], reward: () => ({ resource: 'seeds', amount: 30 }) },
    { weight: 5, target: { kind: 'mine', block: 'hardRock' }, amount: [3, 3], reward: () => ({ resource: 'copper', amount: 1 }) },
];
