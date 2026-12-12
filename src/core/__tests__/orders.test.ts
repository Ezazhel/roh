import { describe, expect, it } from 'vitest';
import { createFarm } from '@/core/peasant/farm';
import { farmOrders } from '@/core/peasant/orders';
import { minerQuests } from '@/core/miner/quests';
import { claimOrder, fillOrders, recordEvent, repairOrders, rerollOrder, updateOrders, type OrderBoard } from '@/core/orders';
import { createRng } from '@/core/rng';

describe('farm orders', () => {
    it('roll a seed among the unlocked ones, an amount in range, and a reward', () => {
        const farm = createFarm(2);
        const generate = farmOrders(farm.unlocked);
        for (let i = 0; i < 200; i++) {
            const order = generate(farm.rng);
            expect(order.target).toEqual({ kind: 'harvest', seedId: 'A' });
            expect(order.amount).toBeGreaterThanOrEqual(5);
            expect(order.amount).toBeLessThanOrEqual(15);
            expect(order.reward).toEqual({ resource: 'seeds', amount: Math.ceil(order.amount * 2 * 1.5) });
        }
        farm.unlocked.push('B');
        const seeds = new Set(Array.from({ length: 200 }, () => generate(farm.rng)).map((order) => order.target.kind === 'harvest' && order.target.seedId));
        expect(seeds).toEqual(new Set(['A', 'B']));
    });

    it('count only harvests of the right seed, then pay once complete', () => {
        const farm = createFarm(2);
        const generate = farmOrders(farm.unlocked);
        fillOrders(farm, generate);
        const order = farm.orders[0]!;
        Object.assign(order, { target: { kind: 'harvest', seedId: 'A' }, amount: 2, reward: { resource: 'seeds', amount: 6 } });
        const wallet = { seeds: 0 };

        recordEvent(farm, { kind: 'harvest', seedId: 'B' });
        recordEvent(farm, { kind: 'harvest', seedId: 'A' });
        expect(claimOrder(farm, wallet, order.id, generate)).toBeNull(); // 1 / 2
        recordEvent(farm, { kind: 'harvest', seedId: 'A' });
        recordEvent(farm, { kind: 'harvest', seedId: 'A' }); // past the amount: capped
        expect(order.progress).toBe(2);

        expect(claimOrder(farm, wallet, order.id, generate)).toEqual({ resource: 'seeds', amount: 6 });
        expect(wallet.seeds).toBe(6);
        expect(farm.orders).toHaveLength(1);
        expect(farm.orders[0]!.id).not.toBe(order.id);
    });

    it('changing an order waits for a 60 s cooldown', () => {
        const farm = createFarm(2);
        const generate = farmOrders(farm.unlocked);
        fillOrders(farm, generate);
        const first = farm.orders[0]!.id;
        expect(rerollOrder(farm, first, generate)).toBe(true);
        const second = farm.orders[0]!.id;
        expect(rerollOrder(farm, second, generate)).toBe(false);
        updateOrders(farm, 60);
        expect(rerollOrder(farm, second, generate)).toBe(true);
    });

    it('orders saved before targets get one', () => {
        const farm = createFarm(2);
        farm.orders = [{ id: 1, seedId: 'B', amount: 3, progress: 1, reward: { seeds: 23 } } as never];
        repairOrders(farm);
        expect(farm.orders[0]).toMatchObject({ target: { kind: 'harvest', seedId: 'B' }, reward: { resource: 'seeds', amount: 23 } });
    });
});

describe('miner quests', () => {
    const board = (): OrderBoard => ({ rng: createRng(5), orders: [], nextOrderId: 1, orderRerollIn: 0 });

    it('come from the weighted list: mostly seeds, sometimes copper', () => {
        const rng = createRng(9);
        const quests = Array.from({ length: 2000 }, () => minerQuests(rng));
        const copper = quests.filter((quest) => quest.reward.resource === 'copper').length / 2000;
        expect(copper).toBeGreaterThan(0.02);
        expect(copper).toBeLessThan(0.09);
        expect(quests.filter((quest) => quest.target.kind === 'mine' && quest.target.block === 'dirt').length / 2000).toBeCloseTo(0.4, 1);
    });

    it('count broken blocks of the right kind, and the deepest block for a depth quest', () => {
        const quests = board();
        quests.orders = [
            { id: 1, target: { kind: 'mine', block: 'rock' }, amount: 2, progress: 0, reward: { resource: 'seeds', amount: 9 } },
            { id: 2, target: { kind: 'depth' }, amount: 10, progress: 0, reward: { resource: 'seeds', amount: 30 } },
        ];
        recordEvent(quests, { kind: 'mine', block: 'dirt', depth: 4 });
        recordEvent(quests, { kind: 'mine', block: 'rock', depth: 7 });
        recordEvent(quests, { kind: 'mine', block: 'rock', depth: 3 });
        expect(quests.orders.map((order) => order.progress)).toEqual([2, 7]);
        const wallet = { seeds: 0 };
        expect(claimOrder(quests, wallet, 1, minerQuests)).toEqual({ resource: 'seeds', amount: 9 });
        expect(wallet.seeds).toBe(9);
    });
});
