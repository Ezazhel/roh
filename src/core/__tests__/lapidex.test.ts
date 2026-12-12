import { describe, expect, it } from 'vitest';
import { BLOCKS } from '@/core/data/blocks';
import { firstDepth, lapidexState, lootChances, recordBlock, type Lapidex } from '@/core/miner/lapidex';

describe('lapidex', () => {
    it('an entry completes after enough breaks, more for higher tiers', () => {
        const lapidex: Lapidex = {};
        expect(lapidexState(lapidex, 'dirt')).toBe('unknown');
        const completed = Array.from({ length: 6 }, () => recordBlock(lapidex, 'dirt'));
        expect(completed).toEqual([false, false, false, false, true, false]); // the 5th break, once
        expect(lapidexState(lapidex, 'dirt')).toBe('complete');
        recordBlock(lapidex, 'rock');
        expect(lapidexState(lapidex, 'rock')).toBe('studying');
        expect([BLOCKS.dirt, BLOCKS.rock, BLOCKS.hardRock, BLOCKS.copper].map((block) => block.lapidexBreaks)).toEqual([5, 15, 30, 50]);
    });

    it('knows where blocks start and the chance of each loot', () => {
        expect(firstDepth('dirt')).toBe(1);
        expect(firstDepth('hardRock')).toBe(3);
        expect(firstDepth('copper')).toBe(8);
        expect(lootChances(BLOCKS.hardRock.loot).map((entry) => entry.chance)).toEqual([0.6, 0.35, 0.05]);
    });
});
