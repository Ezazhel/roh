/** A pickaxe sets the miner's damage and pace. The blacksmith will forge better ones. */
export interface PickaxeDef {
    tier: number;
    name: string;
    /** Damage per hit */
    damage: number;
    /** Seconds between two hits */
    hitTime: number;
}

export const PICKAXES: PickaxeDef[] = [
    { tier: 0, name: 'Pioche en bois', damage: 1, hitTime: 2 },
];

export function getPickaxe(tier: number): PickaxeDef {
    return PICKAXES[Math.min(Math.max(tier, 0), PICKAXES.length - 1)]!;
}
