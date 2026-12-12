import type { ResourceId } from "./resources";

export type BlockId = 'empty' | 'dirt' | 'rock' | 'hardRock' | 'copper';
/** What a block can drop besides soil. */
export type MinedResource = Extract<ResourceId, 'soil' | 'stone' | 'ore' | 'copper'>;

export interface LootEntry {
    weight: number;
    /** null: nothing this time */
    drop: { resource: MinedResource, amount: number } | null;
}

export interface BlockDef {
    id: BlockId;
    name: string;
    color: string;
    /** Damage needed to break it */
    hp: number;
    /** Soil given when it breaks, in [min, max]: the miner's currency */
    soil: readonly [number, number];
    /** One roll on this weighted table when it breaks */
    loot: LootEntry[];
    /** Breaks needed before its Lapidex entry is complete: more for higher tiers */
    lapidexBreaks: number;
}

export const BLOCKS: Record<BlockId, BlockDef> = {
    empty: { id: 'empty', name: 'Vide', color: '#3b2a1e', hp: 0, soil: [0, 0], loot: [], lapidexBreaks: 0 },
    dirt: { id: 'dirt', name: 'Terre', color: '#8b5a2b', hp: 1, soil: [1, 1], loot: [], lapidexBreaks: 5 },
    rock: {
        id: 'rock', name: 'Roche', color: '#7d7d7d', hp: 3, soil: [2, 4],
        loot: [{ weight: 60, drop: null }, { weight: 40, drop: { resource: 'stone', amount: 1 } }],
        lapidexBreaks: 15,
    },
    hardRock: {
        id: 'hardRock', name: 'Roche dure', color: '#4a4f63', hp: 6, soil: [5, 8],
        loot: [
            { weight: 60, drop: { resource: 'stone', amount: 1 } },
            { weight: 35, drop: { resource: 'ore', amount: 1 } },
            { weight: 5, drop: { resource: 'copper', amount: 1 } },
        ],
        lapidexBreaks: 30,
    },
    copper: {
        id: 'copper', name: 'Filon de cuivre', color: '#c56a2d', hp: 8, soil: [6, 10],
        loot: [{ weight: 1, drop: { resource: 'copper', amount: 1 } }],
        lapidexBreaks: 50,
    },
};

/** Blocks that can be mined, from the softest. */
export const MINED_BLOCKS: BlockDef[] = [BLOCKS.dirt, BLOCKS.rock, BLOCKS.hardRock, BLOCKS.copper];

/**
 * How likely each block is at a depth (1 = first row under the surface). Weight 0: not there yet.
 * Dirt thins out, rock and hard rock thicken, copper veins start at depth 8.
 */
export const BLOCK_WEIGHTS: { block: BlockId, weight: (depth: number) => number }[] = [
    { block: 'dirt', weight: (depth) => Math.max(60 - depth * 2, 15) },
    { block: 'rock', weight: (depth) => Math.min(20 + depth * 1.5, 45) },
    { block: 'hardRock', weight: (depth) => (depth >= 3 ? Math.min(depth * 1.5, 35) : 0) },
    { block: 'copper', weight: (depth) => (depth >= 8 ? Math.min(2 + (depth - 8) * 0.5, 8) : 0) },
];
