import { describe, expect, it } from 'vitest';
import { getSeed } from '@/core/data/seeds';
import { createFarm, farmModifiers } from '@/core/peasant/farm';
import { goldenSeedChance, growthTime, harvestYield, MIN_GROWTH_TIME } from '@/core/peasant/mastery';
import { buyUpgrade, nextCost } from '@/core/peasant/upgrades';

const seedA = getSeed('A')!;

describe('upgrades', () => {
    it('costs seeds, more at each level', () => {
        const farm = createFarm(2);
        const wallet = { seeds: 5 };
        expect(buyUpgrade(farm.upgrades, wallet, 'seedYield')).toBe(true);
        expect(wallet.seeds).toBe(0);
        expect(nextCost(farm.upgrades, 'seedYield')).toBe(6); // 5 × 1.15
        expect(nextCost(farm.upgrades, 'growthSpeed')).toBe(25);
        expect(nextCost(farm.upgrades, 'goldenSeed')).toBe(100);
        farm.upgrades.goldenSeed = 2;
        expect(nextCost(farm.upgrades, 'goldenSeed')).toBe(10_000);
        expect(buyUpgrade(farm.upgrades, wallet, 'seedYield')).toBe(false);
    });

    it('seed yield: +5 % per level', () => {
        const farm = createFarm(2);
        farm.upgrades.seedYield = 4;
        expect(harvestYield(seedA, 0, farmModifiers(farm))).toBeCloseTo(2.4);
    });

    it('growth speed: diminishing returns, never under the minimum', () => {
        const farm = createFarm(2);
        farm.upgrades.growthSpeed = 10;
        expect(growthTime(seedA, farmModifiers(farm))).toBeCloseTo(2.5); // 5 s / (1 + 10 × 10 %)
        farm.upgrades.growthSpeed = 1000;
        farm.mastery.A = { level: 5, exp: 0 };
        expect(growthTime(seedA, farmModifiers(farm))).toBe(MIN_GROWTH_TIME);
    });

    it('golden seed: +0.5 % per level, 10 levels at most, stacks with the A milestone', () => {
        const farm = createFarm(2);
        farm.upgrades.goldenSeed = 10;
        expect(goldenSeedChance(farmModifiers(farm))).toBeCloseTo(0.05);
        expect(nextCost(farm.upgrades, 'goldenSeed')).toBeNull();
        expect(buyUpgrade(farm.upgrades, { seeds: 1e9 }, 'goldenSeed')).toBe(false);
        farm.mastery.A = { level: 10, exp: 0 };
        expect(goldenSeedChance(farmModifiers(farm))).toBeCloseTo(0.1);
    });
});
