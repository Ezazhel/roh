export type BlockId = 'empty' | 'dirt' | 'rock' | 'hardRock';
export type MinedResource = 'dirt' | 'stone' | 'ore';

export interface BlockDef {
    id: BlockId;
    name: string;
    color: string;
    /** Energy spent when the block breaks */
    energy: number;
    /** Seconds to break it at mining speed 1 */
    mineTime: number;
    drop: MinedResource | null;
}

export const BLOCKS: Record<BlockId, BlockDef> = {
    empty: { id: 'empty', name: 'Vide', color: '#3b2a1e', energy: 0, mineTime: 0, drop: null },
    dirt: { id: 'dirt', name: 'Terre', color: '#8b5a2b', energy: 1, mineTime: 0.3, drop: 'dirt' },
    rock: { id: 'rock', name: 'Roche', color: '#7d7d7d', energy: 3, mineTime: 0.6, drop: 'stone' },
    hardRock: { id: 'hardRock', name: 'Roche dure', color: '#4a4f63', energy: 6, mineTime: 1, drop: 'ore' },
};
