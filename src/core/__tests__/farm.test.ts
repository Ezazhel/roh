import { describe, expect, it } from 'vitest';
import { getSeed, PLANT_COST } from '@/core/data/seeds';
import { backfillPlanted, createFarm, farmModifiers, grow, harvest, passiveSeedsPerSecond, plant, unlockSeed } from '@/core/peasant/farm';
import { addExp, doubleHarvestChance, growthTime, harvestYield } from '@/core/peasant/mastery';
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
        grow(farm, 4.9);
        expect(farm.grid[0]?.grown).toBe(false);
        grow(farm, 0.2);
        expect(farm.grid[0]?.grown).toBe(true);
        expect(harvest(farm, wallet, 0)).toEqual({ seeds: 2, doubled: false });
        expect(farm.grid[0]).toBeNull();
        expect(farm.mastery.A?.exp).toBe(1);
    });

    it('refuses to plant without seeds or on an occupied cell, even grown', () => {
        const farm = createFarm(2);
        const wallet = { seeds: 1 };
        plant(farm, wallet, 0, 'A');
        expect(plant(farm, wallet, 1, 'A')).toBe(false);
        wallet.seeds = 5;
        expect(plant(farm, wallet, 0, 'A')).toBe(false);
        grow(farm, 10);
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

    it('produces passively from the seeds planted, slow seeds counting more', () => {
        const farm = createFarm(2);
        expect(passiveSeedsPerSecond(farm)).toBe(0);
        const wallet = { seeds: 1000 };
        for (let i = 0; i < 100; i++) {
            plant(farm, wallet, 0, 'A');
            farm.grid[0] = null;
        }
        expect(farm.planted.A).toBe(100);
        expect(1 / passiveSeedsPerSecond(farm)).toBeCloseTo(120); // 1 seed every 2 minutes
        farm.planted.B = 100;
        expect(1 / passiveSeedsPerSecond(farm)).toBeCloseTo(40); // B counts twice as much as A
    });
});

describe('old saves', () => {
    it('estimates the seeds planted from the harvests counted by mastery', () => {
        const farm = createFarm(2);
        farm.mastery.A = { level: 2, exp: 3 }; // 5 + 10 harvests for levels 1 and 2, plus 3
        backfillPlanted(farm);
        expect(farm.planted.A).toBe(18);
        farm.mastery.A = { level: 9, exp: 0 };
        backfillPlanted(farm);
        expect(farm.planted.A).toBe(18); // only once
    });
});

describe('milestones apply to the whole farm', () => {
    it('A level 5 speeds up every crop, B included', () => {
        const farm = createFarm(2);
        farm.mastery.A = { level: 5, exp: 0 };
        expect(growthTime(seedB, farmModifiers(farm))).toBeCloseTo(9);
    });

    it('A level 10 gives a 10 % double harvest', () => {
        const farm = createFarm(2);
        farm.mastery.A = { level: 10, exp: 0 };
        expect(doubleHarvestChance(farmModifiers(farm))).toBeCloseTo(0.1);
        farm.rng = createRng(3);
        let doubled = 0;
        for (let i = 0; i < 1000; i++) {
            farm.grid[0] = { seedId: 'A', progress: 1, grown: true };
            if (harvest(farm, { seeds: 0 }, 0)?.doubled) doubled++;
        }
        expect(doubled).toBeGreaterThan(60);
        expect(doubled).toBeLessThan(140);
    });

    it('B gives +1 yield at 5 and +0.5 % per mastery level at 10, for A too', () => {
        const farm = createFarm(2);
        farm.mastery.B = { level: 5, exp: 0 };
        expect(harvestYield(seedA, 0, farmModifiers(farm))).toBe(3);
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
