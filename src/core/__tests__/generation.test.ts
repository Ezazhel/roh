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
