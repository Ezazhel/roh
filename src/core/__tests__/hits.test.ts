import { describe, expect, it } from 'vitest';
import { createMine, tryMove, updateMine, type Mine, type MinerStats } from '@/core/miner/mine';
import { createRng } from '@/core/rng';

const resources = () => ({ soil: 0, stone: 0, ore: 0, copper: 0 });
const STATS: MinerStats = { energyMax: 20, energyRegen: 0, hitEnergy: 1, luckyHitChance: 0, doubleLootChance: 0, lightRadius: 2, damage: 1, hitTime: 2 };

function rockMine(energy = 20): Mine {
    const mine = createMine(energy, createRng(1));
    mine.rows = mine.rows.map((row) => row.map(() => 'rock' as const));
    return mine;
}

describe('pickaxe hits', () => {
    it('rock: 3 hits of 1 damage, one every 2 s, 1 energy each', () => {
        const mine = rockMine();
        const res = resources();
        tryMove(mine, 0, 1);
        const step = updateMine(mine, 4, STATS, res);
        expect(step.hits).toHaveLength(2);
        expect(mine.action?.hp).toBe(1);
        expect(mine.energy).toBe(18);
        const last = updateMine(mine, 2, STATS, res);
        expect(last.broken).toMatchObject({ block: 'rock', depth: 1 });
        expect(mine.energy).toBe(17);
        expect(res.soil).toBe(last.broken!.loot.soil);
        expect(res.soil).toBeGreaterThanOrEqual(2);
    });

    it('a lucky hit deals double damage, so the rock takes fewer hits and less energy', () => {
        const mine = rockMine();
        tryMove(mine, 0, 1);
        const step = updateMine(mine, 4, { ...STATS, luckyHitChance: 1 }, resources());
        expect(step.hits).toEqual([{ damage: 2, lucky: true }, { damage: 2, lucky: true }]);
        expect(step.broken?.block).toBe('rock');
        expect(mine.energy).toBe(18);
    });

    it('stops hitting when the energy runs out, and a cheaper hit lasts longer', () => {
        const mine = rockMine(2);
        tryMove(mine, 0, 1);
        const step = updateMine(mine, 6, STATS, resources());
        expect(step.hits).toHaveLength(2);
        expect(step.tired).toBe(true);
        expect(mine.action).toBeNull();

        const thrifty = rockMine(2);
        tryMove(thrifty, 0, 1, 0.5);
        const cheap = updateMine(thrifty, 6, { ...STATS, hitEnergy: 0.5 }, resources());
        expect(cheap.broken?.block).toBe('rock');
        expect(thrifty.energy).toBeCloseTo(0.5);
    });

    it('needs the energy of one hit to start', () => {
        expect(tryMove(rockMine(0.4), 0, 1, 0.5)).toBe('tired');
        expect(tryMove(rockMine(0.5), 0, 1, 0.5)).toBe('mining');
    });

    it('drops an action saved before hits existed', () => {
        const mine = rockMine();
        mine.action = { x: 4, y: 0, progress: 0.5 } as never;
        updateMine(mine, 1, STATS, resources());
        expect(mine.action).toBeNull();
    });
});
