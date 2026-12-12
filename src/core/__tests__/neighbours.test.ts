import { describe, expect, it } from 'vitest';
import { cellGrowthTime, createFarm, grow, neighbours, plant } from '@/core/peasant/farm';

/** 2×2 grid: 0 1 / 2 3. */
function farmWith(planted: Record<number, string>) {
    const farm = createFarm(2);
    farm.unlocked.push('B');
    const wallet = { seeds: 10 };
    for (const [index, seedId] of Object.entries(planted)) plant(farm, wallet, Number(index), seedId);
    return farm;
}

describe('neighbour bonuses', () => {
    it('neighbours share a side, no diagonals', () => {
        const farm = createFarm(3);
        expect(neighbours(farm, 4).sort()).toEqual([1, 3, 5, 7]);
        expect(neighbours(farm, 0).sort()).toEqual([1, 3]);
    });

    it('A next to B grows 10 % faster', () => {
        const farm = farmWith({ 0: 'A', 1: 'B' });
        expect(cellGrowthTime(farm, 0)).toBeCloseTo(13.5);
        grow(farm, 13.5);
        expect(farm.grid[0]?.grown).toBe(true);
    });

    it('a diagonal B gives nothing, and an empty cell gives nothing', () => {
        expect(cellGrowthTime(farmWith({ 0: 'A', 3: 'B' }), 0)).toBeCloseTo(15);
        expect(cellGrowthTime(farmWith({ 0: 'A' }), 0)).toBeCloseTo(15);
    });

    it('two B neighbours add up', () => {
        expect(cellGrowthTime(farmWith({ 0: 'A', 1: 'B', 2: 'B' }), 0)).toBeCloseTo(12);
    });
});
