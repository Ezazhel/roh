import { describe, expect, it } from 'vitest';
import { createFarm, farmModifiers } from '@/core/peasant/farm';
import { farmBonusLines } from '@/core/peasant/bonuses';

describe('farmBonusLines', () => {
    it('is empty without bonus', () => {
        expect(farmBonusLines(farmModifiers(createFarm(2)))).toEqual([]);
    });

    it('adds up milestones and upgrades of the same stat, without their source', () => {
        const farm = createFarm(2);
        farm.masteryEnabled = true;
        farm.mastery.A = { level: 10, exp: 0 }; // -10 % growth, +5 % golden
        farm.masteryEnabled = true;
        farm.mastery.B = { level: 5, exp: 0 }; // +1 seed
        farm.upgrades = { growthSpeed: 1, goldenSeed: 2, seedYield: 3 };
        expect(farmBonusLines(farmModifiers(farm))).toEqual([
            '+1 graine par récolte',
            '+15 % de graines par récolte',
            '-15 % de temps de pousse',
            '6 % de chance de graine dorée',
        ]);
    });
});
