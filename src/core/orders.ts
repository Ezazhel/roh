import type { BlockId } from "@/core/data/blocks";
import type { ResourceId, Wallet } from "@/core/data/resources";
import { REROLL_COOLDOWN } from "@/core/data/orders";
import type { Rng } from "@/core/rng";

/** What an order asks for. */
export type OrderTarget =
    | { kind: 'harvest', seedId: string }
    | { kind: 'mine', block: BlockId }
    /** Reach a depth: `amount` is the depth */
    | { kind: 'depth' };

/** What an order pays. */
export interface OrderReward {
    resource: ResourceId;
    amount: number;
}

/** A village order (farm) or quest (mine): reach `amount` on the target, get the reward. */
export interface Order {
    id: number;
    target: OrderTarget;
    amount: number;
    progress: number;
    reward: OrderReward;
}

/** Where orders live: the farm, the miner. */
export interface OrderBoard {
    rng: Rng;
    orders: Order[];
    nextOrderId: number;
    /** Seconds before an order can be changed */
    orderRerollIn: number;
}

/** Rolls the next order of a board. */
export type OrderGenerator = (rng: Rng) => Omit<Order, 'id' | 'progress'>;

/** Something that happened in the game, matched against the targets. */
export type OrderEvent =
    | { kind: 'harvest', seedId: string }
    | { kind: 'mine', block: BlockId, depth: number };

function newOrder(board: OrderBoard, generate: OrderGenerator): Order {
    return { ...generate(board.rng), id: board.nextOrderId++, progress: 0 };
}

/** Fills the board up to `slots` orders. */
export function fillOrders(board: OrderBoard, generate: OrderGenerator, slots = 1) {
    while (board.orders.length < slots) board.orders.push(newOrder(board, generate));
}

export function isComplete(order: Order): boolean {
    return order.progress >= order.amount;
}

/** Counts an event toward every unfinished order it matches. */
export function recordEvent(board: OrderBoard, event: OrderEvent) {
    for (const order of board.orders) {
        if (isComplete(order)) continue;
        const { target } = order;
        if (target.kind === 'harvest' && event.kind === 'harvest' && target.seedId === event.seedId) order.progress++;
        else if (target.kind === 'mine' && event.kind === 'mine' && target.block === event.block) order.progress++;
        else if (target.kind === 'depth' && event.kind === 'mine') order.progress = Math.max(order.progress, event.depth);
    }
}

/** Delivers a completed order and rolls the next one. @returns Its reward, null when it is not complete */
export function claimOrder(board: OrderBoard, wallet: Partial<Wallet>, id: number, generate: OrderGenerator): OrderReward | null {
    const order = board.orders.find((candidate) => candidate.id === id);
    if (!order || !isComplete(order)) return null;
    wallet[order.reward.resource] = (wallet[order.reward.resource] ?? 0) + order.reward.amount;
    board.orders = board.orders.filter((candidate) => candidate !== order);
    fillOrders(board, generate);
    return order.reward;
}

/** Swaps an order for a new one, once per cooldown. */
export function rerollOrder(board: OrderBoard, id: number, generate: OrderGenerator): boolean {
    const index = board.orders.findIndex((order) => order.id === id);
    if (index < 0 || board.orderRerollIn > 0) return false;
    board.orders[index] = newOrder(board, generate);
    board.orderRerollIn = REROLL_COOLDOWN;
    return true;
}

export function updateOrders(board: OrderBoard, deltaTime: number) {
    board.orderRerollIn = Math.max(0, board.orderRerollIn - deltaTime);
}

/** Orders saved before targets existed: { seedId, reward: { seeds } }. */
export function repairOrders(board: OrderBoard) {
    board.orders = board.orders.map((order) => {
        const old = order as Order & { seedId?: string, reward: OrderReward & { seeds?: number } };
        return {
            ...order,
            target: order.target ?? { kind: 'harvest', seedId: old.seedId ?? 'A' },
            reward: typeof old.reward.seeds === 'number' ? { resource: 'seeds', amount: old.reward.seeds } : order.reward,
        };
    });
}
