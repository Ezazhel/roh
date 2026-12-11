import { describe, expect, it } from 'vitest';
import { createFarm, grow, plant } from '@/core/peasant/farm';
import { drySoil, newSoil, pour, refillCan, wateringStats } from '@/core/peasant/watering';

const base = wateringStats([]);

/** `strokes` strokes of the can over a soil. */
function hover(soil = newSoil(), can = { water: 1 }, strokes: number, stats = base) {
    for (let i = 0; i < strokes; i++) pour(soil, can, stats);
    return { soil, can };
}

describe('watering', () => {
    it('1 water gives 1 wetness: a dry soil needs 2, so two cans and 20 strokes', () => {
        const soil = newSoil();
        const can = { water: 1 };
        hover(soil, can, 10);
        expect(can.water).toBeCloseTo(0);
        expect(soil.water).toBeCloseTo(1);
        expect(soil.wet).toBe(false);

        hover(soil, can, 5); // empty can: nothing poured
        expect(soil.water).toBeCloseTo(1);

        can.water = 1;
        hover(soil, can, 10);
        expect(soil.water).toBe(2);
        expect(soil.wet).toBe(true);
        expect(can.water).toBeCloseTo(0);
    });

    it('a partly empty can pours what it has', () => {
        const { soil, can } = hover(newSoil(), { water: 0.3 }, 20);
        expect(soil.water).toBeCloseTo(0.3);
        expect(can.water).toBe(0);
    });

    it('a full soil dries in 15 s, stays wet until dry, and can be topped up any time', () => {
        const soil = { water: 2, wet: true };
        drySoil([soil], 7.5, base);
        expect(soil.water).toBeCloseTo(1);
        expect(soil.wet).toBe(true);

        hover(soil, { water: 1 }, 10); // top up
        expect(soil.water).toBe(2);
        expect(soil.wet).toBe(true);

        drySoil([soil], 15, base);
        expect(soil.water).toBe(0);
        expect(soil.wet).toBe(false);
    });

    it('lower consumption spends less water for the same wetness', () => {
        const thrifty = wateringStats([{ stat: 'waterCanConsumption', mult: -0.1 }]);
        const { soil, can } = hover(newSoil(), { water: 1 }, 5, thrifty);
        expect(soil.water).toBeCloseTo(0.5);
        expect(can.water).toBeCloseTo(0.55);
    });

    it('refill adds 0,15, capped at the can capacity', () => {
        const can = { water: 0 };
        refillCan(can, base);
        expect(can.water).toBeCloseTo(0.15);
        can.water = 0.95;
        refillCan(can, base);
        expect(can.water).toBe(1);
    });

    it('a crop grows twice as fast on wet soil', () => {
        const farm = createFarm(2);
        const wallet = { seeds: 2 };
        plant(farm, wallet, 0, 'A');
        plant(farm, wallet, 1, 'A');
        farm.soil[0] = { water: 2, wet: true };
        grow(farm, 7.5);
        expect(farm.grid[0]?.grown).toBe(true);
        expect(farm.grid[1]?.progress).toBeCloseTo(0.5);
    });
});
