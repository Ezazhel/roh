import { describe, expect, it } from 'vitest';
import { createDiet, dietModifiers, eat, tickBuffs } from '@/core/miner/food';
import { computeStat } from '@/core/stats';

describe('food', () => {
    it('costs seeds and gives a temporary buff that refreshes', () => {
        const diet = createDiet();
        const wallet = { seeds: 12 };
        expect(eat(diet, wallet, 'hearty')).toBe(true);
        expect(wallet.seeds).toBe(7);
        expect(computeStat(20, 'energyMax', dietModifiers(diet))).toBeCloseTo(24);
        tickBuffs(diet, 100);
        eat(diet, wallet, 'hearty');
        expect(diet.buffs).toEqual([{ mealId: 'hearty', remaining: 120 }]);
        tickBuffs(diet, 120);
        expect(diet.buffs).toEqual([]);
        expect(eat(diet, wallet, 'hearty')).toBe(false);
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
