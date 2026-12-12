import { describe, expect, it } from 'vitest';
import { createFarm, grow, harvest, plant } from '@/core/peasant/farm';
import { drySoil, newSoil, obtainWateringCan, pour, refillCan, repairSoil, wateringStats, type Soil } from '@/core/peasant/watering';

const base = wateringStats([]);

/** `strokes` strokes of the can over a soil. */
function hover(soil = newSoil(), can = { owned: true, water: 1 }, strokes: number, stats = base) {
    for (let i = 0; i < strokes; i++) pour(soil, can, stats);
    return { soil, can };
}

describe('watering', () => {
    it('without the can (given by the blacksmith), nothing pours or refills', () => {
        const farm = createFarm(2);
        const can = farm.wateringCan;
        expect(can.owned).toBe(false);
        pour(farm.soil[0]!, can, base);
        refillCan(can, base);
        expect(farm.soil[0]!.water).toBe(0);
        obtainWateringCan(can, base);
        expect(can).toEqual({ owned: true, water: 3 });
        pour(farm.soil[0]!, can, base);
        expect(farm.soil[0]!.water).toBeCloseTo(0.1);
    });

    it('1 water gives 1 wetness: a dry soil needs 2, so two cans and 20 strokes', () => {
        const soil = newSoil();
        const can = { owned: true, water: 1 };
        hover(soil, can, 10);
        expect(can.water).toBeCloseTo(0);
        expect(soil.water).toBeCloseTo(1);
        expect(soil.state).toBe('dry');

        hover(soil, can, 5); // empty can: nothing poured
        expect(soil.water).toBeCloseTo(1);

        can.water = 1;
        hover(soil, can, 10);
        expect(soil.water).toBe(2);
        expect(soil.state).toBe('wet');
        expect(can.water).toBeCloseTo(0);
    });

    it('a partly empty can pours what it has', () => {
        const { soil, can } = hover(newSoil(), { owned: true, water: 0.3 }, 20);
        expect(soil.water).toBeCloseTo(0.3);
        expect(can.water).toBe(0);
    });

    it('dry soil keeps its water: a half-watered cell waits for the rest', () => {
        const soil: Soil = { water: 1.3, state: 'dry' };
        drySoil([soil], 600, base);
        expect(soil).toEqual({ water: 1.3, state: 'dry' });
    });

    it('wet soil dries in 15 s, stays wet until empty, and can be topped up any time', () => {
        const soil: Soil = { water: 2, state: 'wet' };
        drySoil([soil], 7.5, base);
        expect(soil.water).toBeCloseTo(1);
        expect(soil.state).toBe('wet');

        hover(soil, { owned: true, water: 1 }, 10); // top up
        expect(soil.water).toBe(2);
        expect(soil.state).toBe('wet');

        drySoil([soil], 15, base);
        expect(soil).toEqual({ water: 0, state: 'dry' });
    });

    it('repairs soils saved before the state existed', () => {
        const soils = [{ water: 1, wet: true }, { water: 0.5, wet: false }] as unknown as Soil[];
        repairSoil(soils);
        expect(soils).toEqual([{ water: 1, state: 'wet' }, { water: 0.5, state: 'dry' }]);
    });

    it('lower consumption spends less water for the same wetness', () => {
        const thrifty = wateringStats([{ stat: 'waterCanConsumption', mult: -0.1 }]);
        const { soil, can } = hover(newSoil(), { owned: true, water: 1 }, 5, thrifty);
        expect(soil.water).toBeCloseTo(0.5);
        expect(can.water).toBeCloseTo(0.55);
    });

    it('refill adds 0,15, capped at the can capacity', () => {
        const can = { owned: true, water: 0 };
        refillCan(can, base);
        expect(can.water).toBeCloseTo(0.15);
        can.water = 2.95;
        refillCan(can, base);
        expect(can.water).toBe(3);
    });

    it('wet soil: -25 % growth time and +1 seed per harvest', () => {
        const farm = createFarm(2);
        const wallet = { seeds: 2 };
        plant(farm, wallet, 0, 'A');
        plant(farm, wallet, 1, 'A');
        farm.soil[0] = { water: 2, state: 'wet' };
        grow(farm, 11.25); // 15 s × 75 %
        expect(farm.grid[0]?.grown).toBe(true);
        expect(farm.grid[1]?.progress).toBeCloseTo(0.75);
        farm.grid[0]!.ripeFor = 5; // harvested late: only the soil bonus
        expect(harvest(farm, wallet, 0)?.seeds).toBe(3); // 2 + 1
        grow(farm, 3.75);
        farm.grid[1]!.ripeFor = 5;
        expect(harvest(farm, wallet, 1)?.seeds).toBe(2); // dry soil: no bonus
    });
});
