import { describe, expect, it } from 'vitest';
import { createFarm } from '@/core/peasant/farm';
import { claimOrder, fillOrders, generateOrder, recordHarvest, rerollOrder, updateOrders } from '@/core/peasant/orders';

describe('village orders', () => {
    it('rolls a seed among the unlocked ones, an amount in range, and a reward', () => {
        const farm = createFarm(2);
        for (let i = 0; i < 200; i++) {
            const order = generateOrder(farm);
            expect(order.seedId).toBe('A');
            expect(order.amount).toBeGreaterThanOrEqual(5);
            expect(order.amount).toBeLessThanOrEqual(15);
            expect(order.reward.seeds).toBe(Math.ceil(order.amount * 2 * 1.5));
        }
        farm.unlocked.push('B');
        const seeds = new Set(Array.from({ length: 200 }, () => generateOrder(farm)).map((order) => order.seedId));
        expect(seeds).toEqual(new Set(['A', 'B']));
    });

    it('counts only harvests of the right seed, then pays once complete', () => {
        const farm = createFarm(2);
        fillOrders(farm);
        expect(farm.orders).toHaveLength(1);
        const order = farm.orders[0]!;
        Object.assign(order, { seedId: 'A', amount: 2, reward: { seeds: 6 } });
        const wallet = { seeds: 0 };

        recordHarvest(farm, 'B');
        recordHarvest(farm, 'A');
        expect(claimOrder(farm, wallet, order.id)).toBeNull(); // 1 / 2
        recordHarvest(farm, 'A');
        recordHarvest(farm, 'A'); // past the amount: capped
        expect(order.progress).toBe(2);

        expect(claimOrder(farm, wallet, order.id)).toEqual({ seeds: 6 });
        expect(wallet.seeds).toBe(6);
        expect(farm.orders).toHaveLength(1);
        expect(farm.orders[0]!.id).not.toBe(order.id);
    });

    it('changing an order waits for a 60 s cooldown', () => {
        const farm = createFarm(2);
        fillOrders(farm);
        const first = farm.orders[0]!.id;
        expect(rerollOrder(farm, first)).toBe(true);
        const second = farm.orders[0]!.id;
        expect(second).not.toBe(first);
        expect(rerollOrder(farm, second)).toBe(false);
        updateOrders(farm, 60);
        expect(rerollOrder(farm, second)).toBe(true);
    });
});
