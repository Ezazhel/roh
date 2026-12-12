export type BlockId = 'empty' | 'dirt' | 'rock' | 'hardRock';
export type MinedResource = 'dirt' | 'stone' | 'ore';

export interface BlockDef {
    id: BlockId;
    name: string;
    color: string;
    /** Damage needed to break it */
    hp: number;
    drop: MinedResource | null;
}

export const BLOCKS: Record<BlockId, BlockDef> = {
    empty: { id: 'empty', name: 'Vide', color: '#3b2a1e', hp: 0, drop: null },
    dirt: { id: 'dirt', name: 'Terre', color: '#8b5a2b', hp: 1, drop: 'dirt' },
    rock: { id: 'rock', name: 'Roche', color: '#7d7d7d', hp: 3, drop: 'stone' },
    hardRock: { id: 'hardRock', name: 'Roche dure', color: '#4a4f63', hp: 6, drop: 'ore' },
};
