import { describe, expect, it } from 'vitest';
import { getSeed, PLANT_COST } from '@/core/data/seeds';
import { backfillPlanted, createFarm, farmModifiers, grow, harvest, masteryLevel, plant, discoverSeed, rollSeedDiscovery } from '@/core/peasant/farm';
import { createRng } from '@/core/rng';
import { addExp, goldenSeedChance, growthTime, harvestYield } from '@/core/peasant/mastery';
import { createRng } from '@/core/rng';
import { computeStat } from '@/core/stats';

const seedA = getSeed('A')!;
const seedB = getSeed('B')!;

describe('computeStat', () => {
    it('applies (base + flats) × (1 + mults)', () => {
        expect(computeStat(10, 'x', [{ stat: 'x', flat: 2 }, { stat: 'x', mult: 0.5 }, { stat: 'y', flat: 100 }])).toBe(18);
    });
});

describe('farm', () => {
    it('plants, grows and harvests A without replanting', () => {
        const farm = createFarm(2);
        const wallet = { seeds: 1 };
        expect(plant(farm, wallet, 0, 'A')).toBe(true);
        expect(wallet.seeds).toBe(1 - PLANT_COST);
        grow(farm, 14.9);
        expect(farm.grid[0]?.grown).toBe(false);
        grow(farm, 0.2);
        expect(farm.grid[0]?.grown).toBe(true);
        expect(harvest(farm, wallet, 0)).toEqual({ seedId: 'A', seeds: 3, golden: false, timing: 'perfect' }); // ripe 0,1 s ago
        expect(farm.grid[0]).toBeNull();
        expect(farm.mastery.A).toBeUndefined(); // mastery is off in the first loop
    });

    it('gains mastery from harvests once mastery is on', () => {
        const farm = createFarm(2);
        farm.masteryEnabled = true;
        const wallet = { seeds: 1 };
        plant(farm, wallet, 0, 'A');
        grow(farm, 15);
        harvest(farm, wallet, 0);
        expect(farm.mastery.A?.exp).toBe(1);
    });

    it('ignores saved mastery levels while mastery is off', () => {
        const farm = createFarm(2);
        farm.mastery.A = { level: 10, exp: 0 };
        expect(farmModifiers(farm)).toEqual([]);
        expect(masteryLevel(farm, 'A')).toBe(0);
    });

    it('refuses to plant without seeds or on an occupied cell, even grown', () => {
        const farm = createFarm(2);
        const wallet = { seeds: 1 };
        plant(farm, wallet, 0, 'A');
        expect(plant(farm, wallet, 1, 'A')).toBe(false);
        wallet.seeds = 5;
        expect(plant(farm, wallet, 0, 'A')).toBe(false);
        grow(farm, 15);
        expect(plant(farm, wallet, 0, 'A')).toBe(false);
    });

    it('starts with A only; B can be planted once discovered', () => {
        const farm = createFarm(2);
        const wallet = { seeds: 10 };
        expect(farm.unlocked).toEqual(['A']);
        expect(plant(farm, wallet, 0, 'B')).toBe(false);
        expect(discoverSeed(farm, 'B')).toBe(true);
        expect(discoverSeed(farm, 'B')).toBe(false);
        expect(plant(farm, wallet, 0, 'B')).toBe(true);
    });

    it('the miner finds B only in dirt, from depth 5, about 20 % of the time', () => {
        const farm = createFarm(2);
        const rng = createRng();
        const finds = (block: 'dirt' | 'rock', depth: number) =>
            Array.from({ length: 2000 }, () => rollSeedDiscovery(farm, block, depth, rng)).filter(Boolean).length;
        expect(finds('dirt', 4)).toBe(0);
        expect(finds('rock', 8)).toBe(0);
        const rate = finds('dirt', 5) / 2000;
        expect(rate).toBeGreaterThan(0.15);
        expect(rate).toBeLessThan(0.25);
        discoverSeed(farm, 'B');
        expect(finds('dirt', 8)).toBe(0); // known already
    });

    it('counts the seeds planted and harvested', () => {
        const farm = createFarm(2);
        const wallet = { seeds: 10 };
        plant(farm, wallet, 0, 'A');
        grow(farm, 15);
        const result = harvest(farm, wallet, 0);
        expect(farm.planted.A).toBe(1);
        expect(farm.harvested).toBe(result!.seeds);
    });
});

describe('old saves', () => {
    it('estimates the seeds planted from the harvests counted by mastery', () => {
        const farm = createFarm(2);
        farm.masteryEnabled = true;
        farm.mastery.A = { level: 2, exp: 3 }; // 5 + 10 harvests for levels 1 and 2, plus 3
        backfillPlanted(farm);
        expect(farm.planted.A).toBe(18);
        farm.masteryEnabled = true;
        farm.mastery.A = { level: 9, exp: 0 };
        backfillPlanted(farm);
        expect(farm.planted.A).toBe(18); // only once
    });
});

describe('milestones apply to the whole farm', () => {
    it('A level 5 speeds up every crop, B included', () => {
        const farm = createFarm(2);
        farm.masteryEnabled = true;
        farm.mastery.A = { level: 5, exp: 0 };
        expect(growthTime(seedB, farmModifiers(farm))).toBeCloseTo(27); // 30 s - 10 %
    });

    it('A level 10 gives a 5 % golden seed chance', () => {
        const farm = createFarm(2);
        farm.masteryEnabled = true;
        farm.mastery.A = { level: 10, exp: 0 };
        expect(goldenSeedChance(farmModifiers(farm))).toBeCloseTo(0.05);
        farm.rng = createRng(3);
        let golden = 0;
        for (let i = 0; i < 1000; i++) {
            farm.grid[0] = { seedId: 'A', progress: 1, grown: true };
            if (harvest(farm, { seeds: 0 }, 0)?.golden) golden++;
        }
        expect(golden).toBeGreaterThan(25);
        expect(golden).toBeLessThan(75);
    });

    it('B gives +1 yield at 5 and +0.5 % per mastery level at 10, for A too', () => {
        const farm = createFarm(2);
        farm.masteryEnabled = true;
        farm.mastery.B = { level: 5, exp: 0 };
        expect(harvestYield(seedA, 0, farmModifiers(farm))).toBe(3);
        farm.masteryEnabled = true;
        farm.mastery.B = { level: 10, exp: 0 };
        expect(harvestYield(seedA, 4, farmModifiers(farm))).toBeCloseTo(3 * 1.04);
    });
});

describe('mastery', () => {
    it('levels up and carries the extra exp', () => {
        const mastery = { level: 0, exp: 0 };
        expect(addExp(mastery, seedA, 6)).toBe(true);
        expect(mastery).toEqual({ level: 1, exp: 1 });
    });

    it('gives +0.5 % yield per level', () => {
        expect(harvestYield(seedA, 4)).toBeCloseTo(2 * 1.02);
    });
});
