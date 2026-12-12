import { describe, expect, it } from 'vitest';
import { BLOCKS } from '@/core/data/blocks';
import { blockAt, createMine, rollLoot } from '@/core/miner/mine';
import { weightedPick } from '@/core/random';
import { createRng } from '@/core/rng';

describe('weighted pick', () => {
    it('follows the weights and never picks weight 0', () => {
        const rng = createRng(7);
        const entries = [{ id: 'a', weight: 3 }, { id: 'b', weight: 1 }, { id: 'c', weight: 0 }];
        const counts: Record<string, number> = { a: 0, b: 0, c: 0 };
        for (let i = 0; i < 4000; i++) counts[weightedPick(entries, rng)!.id]!++;
        expect(counts.c).toBe(0);
        expect(counts.a! / 4000).toBeCloseTo(0.75, 1);
    });
});

describe('loot', () => {
    it('every block gives soil in its range; harder blocks give more', () => {
        const rng = createRng(3);
        for (const id of ['dirt', 'rock', 'hardRock', 'copper'] as const) {
            const [min, max] = BLOCKS[id].soil;
            for (let i = 0; i < 200; i++) {
                const loot = rollLoot(id, 0, rng);
                expect(loot.soil).toBeGreaterThanOrEqual(min);
                expect(loot.soil).toBeLessThanOrEqual(max);
            }
        }
        expect(BLOCKS.rock.soil[0]).toBeGreaterThan(BLOCKS.dirt.soil[1]);
    });

    it('a copper vein always gives copper; double loot doubles soil and drop', () => {
        const loot = rollLoot('copper', 1, createRng(1));
        expect(loot.doubled).toBe(true);
        expect(loot.drop).toEqual({ resource: 'copper', amount: 2 });
        expect(loot.soil).toBeGreaterThanOrEqual(12);
    });

    it('copper veins only from depth 8, hard rock from depth 3', () => {
        const mine = createMine(5, createRng(11));
        blockAt(mine, 0, 199); // generates 200 rows
        const depthsOf = (block: string) => mine.rows.flatMap((row, y) => (row.includes(block as never) ? [y + 1] : []));
        expect(Math.min(...depthsOf('copper'))).toBeGreaterThanOrEqual(8);
        expect(Math.min(...depthsOf('hardRock'))).toBeGreaterThanOrEqual(3);
        expect(depthsOf('copper').length).toBeGreaterThan(0);
    });
});
