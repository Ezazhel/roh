import { describe, expect, it } from 'vitest';
import { createFarm, grow, harvest, plant } from '@/core/peasant/farm';

/** An A crop grown exactly, then left `after` seconds. */
function ripeCrop(after: number, offline = false) {
    const farm = createFarm(2);
    const wallet = { seeds: 1 };
    plant(farm, wallet, 0, 'A');
    grow(farm, 15, offline);
    if (after > 0) grow(farm, after, offline);
    return { farm, wallet };
}

describe('harvest timing', () => {
    it('perfect within 0,15 s of ripening: +1 seed', () => {
        const { farm, wallet } = ripeCrop(0.1);
        expect(harvest(farm, wallet, 0)).toMatchObject({ seeds: 3, timing: 'perfect' });
    });

    it('good within 1 s: no bonus', () => {
        const { farm, wallet } = ripeCrop(0.5);
        expect(harvest(farm, wallet, 0)).toMatchObject({ seeds: 2, timing: 'good' });
    });

    it('late after that', () => {
        const { farm, wallet } = ripeCrop(2);
        expect(harvest(farm, wallet, 0)).toMatchObject({ seeds: 2, timing: 'late' });
    });

    it('counts the part of a step past ripeness', () => {
        const farm = createFarm(2);
        plant(farm, { seeds: 1 }, 0, 'A');
        grow(farm, 14.9);
        grow(farm, 0.3); // ripened 0,2 s into this step
        expect(farm.grid[0]?.ripeFor).toBeCloseTo(0.2);
    });

    it('a crop that ripened offline, or from an old save, is late', () => {
        const { farm, wallet } = ripeCrop(0, true);
        expect(harvest(farm, wallet, 0)?.timing).toBe('late');
        const old = ripeCrop(0.05);
        delete old.farm.grid[0]!.ripeFor;
        expect(harvest(old.farm, old.wallet, 0)?.timing).toBe('late');
    });
});
