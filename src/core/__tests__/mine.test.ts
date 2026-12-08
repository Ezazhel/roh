import { describe, expect, it } from 'vitest';
import { BASE_MINER_STATS, blockAt, climbUp, createMine, SURFACE_Y, tryMove, updateMine, type Mine } from '@/core/miner/mine';
import { createRng } from '@/core/rng';

const resources = () => ({ dirt: 0, stone: 0, ore: 0 });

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
        updateMine(mine, 0.31, BASE_MINER_STATS, res);
        expect(res.dirt).toBe(1);
        expect(mine.energy).toBe(19);
        expect(mine.player).toEqual({ x: 4, y: 0 });
        expect(blockAt(mine, 4, 0)).toBe('empty');
    });

    it('refuses to mine without enough energy', () => {
        const mine = dirtMine(0.5);
        expect(tryMove(mine, 0, 1)).toBe('tired');
    });

    it('cannot dig upward but walks back through dug cells', () => {
        const mine = dirtMine();
        const res = resources();
        tryMove(mine, 0, 1);
        updateMine(mine, 1, BASE_MINER_STATS, res);
        tryMove(mine, 0, 1);
        updateMine(mine, 1, BASE_MINER_STATS, res);
        expect(mine.player).toEqual({ x: 4, y: 1 });
        expect(tryMove(mine, 1, -1)).toBe('blocked'); // (5, 0) is dirt
        expect(tryMove(mine, 0, -1)).toBe('moved');
        expect(tryMove(mine, 0, -1)).toBe('moved');
        expect(mine.player.y).toBe(SURFACE_Y);
        expect(tryMove(mine, 0, -1)).toBe('blocked');
        expect(mine.deepest).toBe(2);
    });

    it('regenerates energy only at the surface, and climbUp makes a new mine', () => {
        const mine = dirtMine(10);
        const res = resources();
        tryMove(mine, 0, 1);
        updateMine(mine, 1, BASE_MINER_STATS, res);
        updateMine(mine, 2, BASE_MINER_STATS, res);
        expect(mine.energy).toBe(9);
        const oldRows = JSON.stringify(mine.rows);
        climbUp(mine);
        expect(mine.player.y).toBe(SURFACE_Y);
        expect(JSON.stringify(mine.rows)).not.toBe(oldRows);
        updateMine(mine, 2, BASE_MINER_STATS, res);
        expect(mine.energy).toBe(13);
        updateMine(mine, 100, BASE_MINER_STATS, res);
        expect(mine.energy).toBe(BASE_MINER_STATS.energyMax);
    });
});
