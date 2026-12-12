import { describe, expect, it } from 'vitest';
import { getSeed } from '@/core/data/seeds';
import { createFarm, farmModifiers } from '@/core/peasant/farm';
import { goldenSeedChance, growthTime, harvestYield, MIN_GROWTH_TIME } from '@/core/peasant/mastery';
import { buyUpgrade, nextCost } from '@/core/peasant/upgrades';
import { dryingTime, wateringStats } from '@/core/peasant/watering';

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

    it('growth speed: -5 % per level, 5 levels, costs ×4', () => {
        const farm = createFarm(2);
        const costs = [];
        for (let level = 0; level < 5; level++) {
            costs.push(nextCost(farm.upgrades, 'growthSpeed'));
            farm.upgrades.growthSpeed = level + 1;
        }
        expect(costs).toEqual([25, 100, 400, 1600, 6400]);
        expect(nextCost(farm.upgrades, 'growthSpeed')).toBeNull();
        expect(growthTime(seedA, farmModifiers(farm))).toBeCloseTo(11.25); // 15 s × (1 - 25 %)
        farm.upgrades.growthSpeed = 50; // old save, before the cap: counts as level 5
        expect(growthTime(seedA, farmModifiers(farm))).toBeCloseTo(11.25);
        farm.masteryEnabled = true;
        farm.mastery.A = { level: 5, exp: 0 };
        farm.upgrades.growthSpeed = 5;
        expect(growthTime(seedA, [...farmModifiers(farm), { stat: 'growthTime', mult: -1 }])).toBe(MIN_GROWTH_TIME);
    });

    it('watering upgrades: more water per refill, slower drying', () => {
        const farm = createFarm(2);
        farm.upgrades = { canRefill: 2, wetSoil: 5 };
        const stats = wateringStats(farmModifiers(farm));
        expect(stats.waterCanRefill).toBeCloseTo(0.25);
        expect(dryingTime(stats)).toBeCloseTo(30);
        expect(nextCost(farm.upgrades, 'wetSoil')).toBeNull();
    });

    it('golden seed: +0.5 % per level, 10 levels at most, stacks with the A milestone', () => {
        const farm = createFarm(2);
        farm.upgrades.goldenSeed = 10;
        expect(goldenSeedChance(farmModifiers(farm))).toBeCloseTo(0.05);
        expect(nextCost(farm.upgrades, 'goldenSeed')).toBeNull();
        expect(buyUpgrade(farm.upgrades, { seeds: 1e9 }, 'goldenSeed')).toBe(false);
        farm.masteryEnabled = true;
        farm.mastery.A = { level: 10, exp: 0 };
        expect(goldenSeedChance(farmModifiers(farm))).toBeCloseTo(0.1);
    });
});
