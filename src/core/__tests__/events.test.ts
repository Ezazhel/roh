import { describe, expect, it } from 'vitest';
import { cellGrowthTime, createFarm, plant } from '@/core/peasant/farm';
import { chaseCrow, crowOn, startEvent, updateEvents } from '@/core/peasant/events';

const SOIL_MAX = 2;
const empty = (farm: ReturnType<typeof createFarm>) => (index: number) => (farm.grid[index] = null);

function plantedFarm() {
    const farm = createFarm(2);
    plant(farm, { seeds: 1 }, 0, 'A');
    return farm;
}

describe('random events', () => {
    it('starts one when the countdown runs out, then rolls the next countdown', () => {
        const farm = plantedFarm();
        farm.nextEventIn = 1;
        updateEvents(farm, 1, SOIL_MAX, empty(farm));
        expect(farm.event).not.toBeNull();
        updateEvents(farm, 60, SOIL_MAX, empty(farm));
        expect(farm.event).toBeNull();
        expect(farm.nextEventIn).toBeGreaterThanOrEqual(60);
        expect(farm.nextEventIn).toBeLessThanOrEqual(120);
    });

    it('a crow left alone eats the crop', () => {
        const farm = plantedFarm();
        expect(startEvent(farm, 'crow')).toBe(true);
        expect(crowOn(farm, 0)).toBe(true);
        updateEvents(farm, 6, SOIL_MAX, empty(farm));
        expect(farm.grid[0]).toBeNull();
        expect(farm.event).toBeNull();
    });

    it('clicking the crow chases it: +1 seed and the crop is safe', () => {
        const farm = plantedFarm();
        startEvent(farm, 'crow');
        const wallet = { seeds: 0 };
        expect(chaseCrow(farm, wallet, 1)).toBe(0); // wrong cell
        expect(chaseCrow(farm, wallet, 0)).toBe(1);
        expect(wallet.seeds).toBe(1);
        updateEvents(farm, 10, SOIL_MAX, empty(farm));
        expect(farm.grid[0]).not.toBeNull();
    });

    it('no crow without a planted cell', () => {
        expect(startEvent(createFarm(2), 'crow')).toBe(false);
    });

    it('sun: -25 % growth time while it shines', () => {
        const farm = plantedFarm();
        startEvent(farm, 'sun');
        expect(cellGrowthTime(farm, 0)).toBeCloseTo(11.25);
        updateEvents(farm, 20, SOIL_MAX, empty(farm));
        expect(cellGrowthTime(farm, 0)).toBeCloseTo(15);
    });

    it('rain wets dry soil, even without the watering can', () => {
        const farm = createFarm(2);
        startEvent(farm, 'rain');
        updateEvents(farm, 5, SOIL_MAX, empty(farm));
        expect(farm.soil[0]).toEqual({ water: 1.5, state: 'dry' });
        updateEvents(farm, 2, SOIL_MAX, empty(farm));
        expect(farm.soil[0]?.state).toBe('wet');
    });
});

describe('events and offline time', () => {
    it('no event fires and no crow eats while an absence is replayed', async () => {
        const { createPinia, setActivePinia } = await import('pinia');
        const { catchUp, registerSystem } = await import('@/core/gameLoop');
        const { farmSystem } = await import('@/systems/farm');
        const { usePeasantStore } = await import('@/stores/peasant');
        setActivePinia(createPinia());
        registerSystem(farmSystem);
        const farm = usePeasantStore().farm;
        plant(farm, { seeds: 1 }, 0, 'A');
        farm.nextEventIn = 5;
        catchUp(3600);
        expect(farm.event).toBeNull();
        expect(farm.nextEventIn).toBe(5);

        startEvent(farm, 'crow');
        catchUp(3600);
        expect(farm.grid[0]).not.toBeNull();
    });
});
