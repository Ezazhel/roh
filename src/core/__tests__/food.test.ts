import { describe, expect, it } from 'vitest';
import { BUFF_DURATION, createDiet, DIGESTION_TIME, dietModifiers, digest, eat } from '@/core/miner/food';
import { computeStat } from '@/core/stats';

describe('food', () => {
    it('fills the single stomach slot, then digests before the next meal', () => {
        const diet = createDiet();
        const wallet = { seeds: 20 };
        expect(eat(diet, wallet, 'hearty')).toBe(true);
        expect(wallet.seeds).toBe(15);
        expect(computeStat(20, 'energyMax', dietModifiers(diet))).toBeCloseTo(24);

        // One slot: no second meal, whatever it is, until digestion ends.
        expect(eat(diet, wallet, 'quick')).toBe(false);
        expect(eat(diet, wallet, 'hearty')).toBe(false);

        digest(diet, BUFF_DURATION);
        expect(computeStat(20, 'energyMax', dietModifiers(diet))).toBe(20);
        expect(eat(diet, wallet, 'quick')).toBe(false);

        digest(diet, DIGESTION_TIME - BUFF_DURATION);
        expect(diet.stomach[0]?.mealId).toBeNull();
        expect(eat(diet, wallet, 'quick')).toBe(true);
    });

    it('refuses a meal without enough seeds', () => {
        expect(eat(createDiet(), { seeds: 4 }, 'hearty')).toBe(false);
    });

    it('gives a dynasty bonus every 10 meals', () => {
        const diet = createDiet();
        diet.eaten.hearty = 20;
        diet.eaten.quick = 10;
        const modifiers = dietModifiers(diet);
        expect(computeStat(20, 'energyMax', modifiers)).toBe(24);
        expect(computeStat(2, 'energyRegen', modifiers)).toBeCloseTo(2.1);
    });
});
