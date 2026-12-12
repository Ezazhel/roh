import { describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { nextCost } from '@/core/upgrades';
import { useMinerStore } from '@/stores/miner';
import { useResourcesStore } from '@/stores/resources';

describe('miner upgrades', () => {
    it('cost soil, not seeds', () => {
        setActivePinia(createPinia());
        const miner = useMinerStore();
        const resources = useResourcesStore();
        resources.seeds = 1000;
        miner.buyUpgrade('training');
        expect(miner.upgrades.training).toBeUndefined();
        resources.soil = 10;
        miner.buyUpgrade('training');
        expect(miner.upgrades.training).toBe(1);
        expect(resources.soil).toBe(0);
        expect(resources.seeds).toBe(1000);
        expect(nextCost(miner.upgrades, 'training')).toBe(12); // 10 × 1.15
    });

    it('change the miner stats', () => {
        setActivePinia(createPinia());
        const miner = useMinerStore();
        miner.upgrades = { training: 3, breath: 2, thriftyHits: 4, luckyHit: 2, minerEye: 1 };
        expect(miner.stats.energyMax).toBe(8);
        expect(miner.stats.energyRegen).toBeCloseTo(0.6);
        expect(miner.stats.hitEnergy).toBeCloseTo(0.8);
        expect(miner.stats.luckyHitChance).toBeCloseTo(0.1);
        expect(miner.stats.doubleLootChance).toBeCloseTo(0.05);
        expect(miner.stats.hitTime).toBe(2); // the pickaxe's pace, not an upgrade
    });
});
