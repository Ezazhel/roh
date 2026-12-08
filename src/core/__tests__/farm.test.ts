import { describe, expect, it } from 'vitest';
import { PLANT_COST } from '@/core/data/seeds';
import { createFarm, grow, harvest, passiveSeedsPerSecond, plant, unlockSeed } from '@/core/peasant/farm';
import { addExp, growthTime, harvestYield } from '@/core/peasant/mastery';
import { getSeed } from '@/core/data/seeds';
import { computeStat } from '@/core/stats';

const seedA = getSeed('A')!;

describe('computeStat', () => {
    it('applies (base + flats) × (1 + mults)', () => {
        expect(computeStat(10, 'x', [{ stat: 'x', flat: 2 }, { stat: 'x', mult: 0.5 }, { stat: 'y', flat: 100 }])).toBe(18);
    });
});

describe('farm', () => {
    it('plants, grows and harvests A', () => {
        const farm = createFarm(2);
        const wallet = { seeds: 1 };
        expect(plant(farm, wallet, 0, 'A')).toBe(true);
        expect(wallet.seeds).toBe(1 - PLANT_COST);
        grow(farm, 4.9);
        expect(farm.grid[0]?.grown).toBe(false);
        grow(farm, 0.2);
        expect(farm.grid[0]?.grown).toBe(true);
        expect(harvest(farm, wallet, 0)).toBe(2);
        expect(farm.grid[0]).toBeNull();
        expect(farm.mastery.A?.exp).toBe(1);
    });

    it('refuses to plant without seeds or on a growing cell', () => {
        const farm = createFarm(2);
        const wallet = { seeds: 1 };
        plant(farm, wallet, 0, 'A');
        expect(plant(farm, wallet, 1, 'A')).toBe(false);
        wallet.seeds = 5;
        expect(plant(farm, wallet, 0, 'A')).toBe(false);
    });

    it('needs B to be unlocked once for 50 seeds', () => {
        const farm = createFarm(2);
        const wallet = { seeds: 49 };
        expect(plant(farm, wallet, 0, 'B')).toBe(false);
        expect(unlockSeed(farm, wallet, 'B')).toBe(false);
        wallet.seeds = 51;
        expect(unlockSeed(farm, wallet, 'B')).toBe(true);
        expect(wallet.seeds).toBe(1);
        expect(plant(farm, wallet, 0, 'B')).toBe(true);
    });

    it('produces nothing passively without mastery', () => {
        const farm = createFarm(2);
        plant(farm, { seeds: 1 }, 0, 'A');
        expect(passiveSeedsPerSecond(farm)).toBe(0);
        farm.mastery.A = { level: 10, exp: 0 };
        expect(passiveSeedsPerSecond(farm)).toBeGreaterThan(0);
    });
});

describe('mastery', () => {
    it('levels up and carries the extra exp', () => {
        const mastery = { level: 0, exp: 0 };
        expect(addExp(mastery, seedA, 6)).toBe(true);
        expect(mastery).toEqual({ level: 1, exp: 1 });
    });

    it('gives +0.5 % yield per level and applies milestones', () => {
        expect(harvestYield(seedA, 4)).toBeCloseTo(2 * 1.02);
        expect(growthTime(seedA, 5)).toBeCloseTo(4.5);
        expect(harvestYield(seedA, 10)).toBeCloseTo(3 * 1.05);
    });
});
