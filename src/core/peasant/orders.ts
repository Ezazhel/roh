import { getSeed } from "@/core/data/seeds";
import { ORDER_AMOUNTS, ORDER_REWARD_FACTOR, ORDER_SLOTS, REROLL_COOLDOWN, type OrderReward } from "@/core/data/orders";
import { nextRandom, type Rng } from "@/core/rng";

/** A village order: harvest `amount` crops of a seed, get the reward. */
export interface Order {
    id: number;
    seedId: string;
    amount: number;
    /** Harvests counted so far */
    progress: number;
    reward: OrderReward;
}

/** The part of the farm orders need; farm.ts passes the farm itself. */
export interface OrderFarm {
    unlocked: readonly string[];
    rng: Rng;
    orders: Order[];
    nextOrderId: number;
    /** Seconds before an order can be changed */
    orderRerollIn: number;
}

/** A random order among the unlocked seeds. */
export function generateOrder(farm: OrderFarm): Order {
    const seeds = farm.unlocked.filter((id) => ORDER_AMOUNTS[id] && getSeed(id));
    const seedId = seeds[Math.floor(nextRandom(farm.rng) * seeds.length)] ?? 'A';
    const [min, max] = ORDER_AMOUNTS[seedId] ?? [5, 15];
    const amount = min + Math.floor(nextRandom(farm.rng) * (max - min + 1));
    const rewardSeeds = Math.ceil(amount * (getSeed(seedId)?.harvestYield ?? 1) * ORDER_REWARD_FACTOR);
    return { id: farm.nextOrderId++, seedId, amount, progress: 0, reward: { seeds: rewardSeeds } };
}

/** Fills the empty order slots. */
export function fillOrders(farm: OrderFarm) {
    while (farm.orders.length < ORDER_SLOTS) farm.orders.push(generateOrder(farm));
}

export function isComplete(order: Order): boolean {
    return order.progress >= order.amount;
}

/** A harvest counts for every unfinished order of that seed. */
export function recordHarvest(farm: OrderFarm, seedId: string) {
    for (const order of farm.orders) {
        if (order.seedId === seedId && !isComplete(order)) order.progress++;
    }
}

/** Delivers a completed order. @returns Its reward, null when it is not complete */
export function claimOrder(farm: OrderFarm, wallet: { seeds: number }, id: number): OrderReward | null {
    const order = farm.orders.find((candidate) => candidate.id === id);
    if (!order || !isComplete(order)) return null;
    wallet.seeds += order.reward.seeds;
    farm.orders = farm.orders.filter((candidate) => candidate !== order);
    fillOrders(farm);
    return order.reward;
}

/** Swaps an order for a new one, once per cooldown. */
export function rerollOrder(farm: OrderFarm, id: number): boolean {
    const index = farm.orders.findIndex((order) => order.id === id);
    if (index < 0 || farm.orderRerollIn > 0) return false;
    farm.orders[index] = generateOrder(farm);
    farm.orderRerollIn = REROLL_COOLDOWN;
    return true;
}

export function updateOrders(farm: OrderFarm, deltaTime: number) {
    farm.orderRerollIn = Math.max(0, farm.orderRerollIn - deltaTime);
}
