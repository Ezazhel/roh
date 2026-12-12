import { describe, expect, it } from 'vitest';
import { advanceGeneration, createDynasty, GENERATION_THRESHOLD, inheritedSeeds } from '@/core/generation';
import { createFarm } from '@/core/peasant/farm';

describe('generation', () => {
    it('hands over to the miner with 1 % of the seeds harvested, the rest is lost', () => {
        const dynasty = createDynasty();
        const farm = createFarm(2);
        farm.harvested = 2500;
        const wallet = { seeds: GENERATION_THRESHOLD - 1 };
        expect(advanceGeneration(dynasty, wallet, farm)).toBe(false);

        wallet.seeds = 340;
        expect(inheritedSeeds(farm)).toBe(25);
        expect(advanceGeneration(dynasty, wallet, farm)).toBe(true);
        expect(wallet.seeds).toBe(25);
        expect(dynasty.path).toEqual(['peasant', 'miner']);
        expect(dynasty.generation).toBe(2);
        // Only once: the miner cannot hand over again.
        expect(advanceGeneration(dynasty, { seeds: 1000 }, farm)).toBe(false);
    });
});

describe('miner hand-over', () => {
    it('needs 5 copper, then the blacksmith takes over and everything is kept', () => {
        const dynasty = createDynasty();
        dynasty.path.push('miner');
        const farm = createFarm(2);
        const wallet = { seeds: 50, copper: 4, soil: 30 };
        expect(advanceGeneration(dynasty, wallet, farm)).toBe(false);
        wallet.copper = 5;
        expect(advanceGeneration(dynasty, wallet, farm)).toBe(true);
        expect(dynasty.path).toEqual(['peasant', 'miner', 'blacksmith']);
        expect(wallet).toEqual({ seeds: 50, copper: 5, soil: 30 });
        // The blacksmith has no goal yet.
        expect(advanceGeneration(dynasty, { copper: 100 }, farm)).toBe(false);
    });
});
