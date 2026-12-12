import { describe, expect, it } from 'vitest';
import { BLOCKS } from '@/core/data/blocks';
import { firstDepth, lootChances, recordBlock, type Lapidex } from '@/core/miner/lapidex';

describe('lapidex', () => {
    it('a first break is a new entry, then it counts', () => {
        const lapidex: Lapidex = {};
        expect(recordBlock(lapidex, 'rock')).toBe(true);
        expect(recordBlock(lapidex, 'rock')).toBe(false);
        expect(lapidex.rock).toBe(2);
    });

    it('knows where blocks start and the chance of each loot', () => {
        expect(firstDepth('dirt')).toBe(1);
        expect(firstDepth('hardRock')).toBe(3);
        expect(firstDepth('copper')).toBe(8);
        expect(lootChances(BLOCKS.hardRock.loot).map((entry) => entry.chance)).toEqual([0.6, 0.35, 0.05]);
    });
});
