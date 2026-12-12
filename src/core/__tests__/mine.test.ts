import { describe, expect, it } from 'vitest';
import { blockAt, createMine, exitMine, lightAt, repairMine, rideElevator, SURFACE_Y, tryMove, updateMine, type Mine } from '@/core/miner/mine';
import { createRng } from '@/core/rng';

const resources = () => ({ soil: 0, stone: 0, ore: 0, copper: 0 });
/** Fixed stats so the tests do not move with balancing. */
const STATS = { energyMax: 20, energyRegen: 2, hitEnergy: 1, luckyHitChance: 0, doubleLootChance: 0, lightRadius: 2, damage: 1, hitTime: 2 };

/** A mine whose first rows are all dirt, for predictable tests. */
function dirtMine(energy = 20): Mine {
    const mine = createMine(energy, createRng(1));
    mine.rows = mine.rows.map((row) => row.map(() => 'dirt' as const));
    return mine;
}

describe('mine', () => {
    it('starts at the surface with rows below', () => {
        const mine = createMine(20, createRng(1));
        expect(mine.player.y).toBe(SURFACE_Y);
        expect(mine.rows.length).toBeGreaterThan(10);
    });

    it('mines the block below, spends energy, drops the resource and moves in', () => {
        const mine = dirtMine();
        const res = resources();
        expect(tryMove(mine, 0, 1)).toBe('mining');
        expect(tryMove(mine, 1, 0)).toBe('busy');
        updateMine(mine, 1.9, STATS, res);
        expect(res.soil).toBe(0); // the first hit lands after 2 s
        updateMine(mine, 0.1, STATS, res);
        expect(res.soil).toBe(1);
        expect(mine.energy).toBe(19);
        expect(mine.player).toEqual({ x: 3, y: 0 });
        expect(blockAt(mine, 3, 0)).toBe('empty');
    });

    it('refuses to mine without enough energy', () => {
        const mine = dirtMine(0.5);
        expect(tryMove(mine, 0, 1)).toBe('tired');
    });

    it('never goes back up, even through dug cells', () => {
        const mine = dirtMine();
        const res = resources();
        tryMove(mine, 0, 1);
        updateMine(mine, 2, STATS, res);
        expect(mine.player).toEqual({ x: 3, y: 0 });
        expect(tryMove(mine, 0, -1)).toBe('blocked');
        expect(mine.player).toEqual({ x: 3, y: 0 });
    });

    it('regenerates energy only at the surface, and exitMine makes a new mine', () => {
        const mine = dirtMine(10);
        const res = resources();
        tryMove(mine, 0, 1);
        updateMine(mine, 2, STATS, res);
        updateMine(mine, 2, STATS, res);
        expect(mine.energy).toBe(9);
        const oldRows = JSON.stringify(mine.rows);
        exitMine(mine);
        expect(mine.player.y).toBe(SURFACE_Y);
        expect(JSON.stringify(mine.rows)).not.toBe(oldRows);
        updateMine(mine, 2, STATS, res);
        expect(mine.energy).toBe(13);
        updateMine(mine, 100, STATS, res);
        expect(mine.energy).toBe(STATS.energyMax);
    });
});

describe('expedition recap', () => {
    it('counts blocks, soil and loot, then marks a new record', () => {
        const mine = dirtMine();
        const res = resources();
        tryMove(mine, 0, 1);
        updateMine(mine, 2, STATS, res);
        tryMove(mine, 0, 1);
        updateMine(mine, 2, STATS, res);
        const recap = exitMine(mine);
        expect(recap).toMatchObject({ broken: { dirt: 2 }, soil: 2, deepest: 2, newRecord: true });
        expect(mine.bestDepth).toBe(2);
        expect(mine.expedition).toEqual({ broken: {}, soil: 0, loot: {} });
        expect(exitMine(mine).newRecord).toBe(false);
    });

    it('a mine saved 9 wide restarts 7 wide', () => {
        const mine = dirtMine();
        mine.width = 9;
        repairMine(mine);
        expect(mine.width).toBe(7);
        expect(mine.rows[0]).toHaveLength(7);
        expect(mine.player).toEqual({ x: 3, y: SURFACE_Y });
    });
});

describe('elevator', () => {
    it('takes the miner from the surface down to a stop, for free', () => {
        const mine = dirtMine(5);
        expect(rideElevator(mine, 6)).toBe(true);
        expect(mine.player).toEqual({ x: 3, y: 5 });
        expect(mine.energy).toBe(5);
        expect(mine.deepest).toBe(6);
        expect(blockAt(mine, 3, 2)).toBe('empty');
        expect(rideElevator(mine, 9)).toBe(false); // only from the surface
    });
});

describe('light', () => {
    it('lit near the miner, dim just past the lantern, dark beyond; dug cells stay seen', () => {
        const mine = dirtMine();
        rideElevator(mine, 5); // miner at (3, 4), the shaft above is dug
        expect(lightAt(mine, 3, 6, 2)).toBe('lit');
        expect(lightAt(mine, 3, 7, 2)).toBe('dim');
        expect(lightAt(mine, 3, 9, 2)).toBe('dark');
        expect(lightAt(mine, 3, 9, 5)).toBe('lit'); // a better lantern
        expect(lightAt(mine, 3, 0, 2)).toBe('lit'); // dug shaft
        expect(lightAt(mine, 0, SURFACE_Y, 2)).toBe('lit');
    });
});
