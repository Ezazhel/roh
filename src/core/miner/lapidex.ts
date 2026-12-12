import { BLOCK_WEIGHTS, BLOCKS, type BlockId, type LootEntry } from "@/core/data/blocks";

/** Blocks broken at least once, and how many times: across every expedition of the dynasty. */
export type Lapidex = Partial<Record<BlockId, number>>;

/** @returns true when this block is a new entry */
export function recordBlock(lapidex: Lapidex, block: BlockId): boolean {
    const isNew = !lapidex[block];
    lapidex[block] = (lapidex[block] ?? 0) + 1;
    return isNew;
}

/** The shallowest depth the block can appear at, null when never. */
export function firstDepth(block: BlockId, maxDepth = 200): number | null {
    const entry = BLOCK_WEIGHTS.find((candidate) => candidate.block === block);
    if (!entry) return null;
    for (let depth = 1; depth <= maxDepth; depth++) if (entry.weight(depth) > 0) return depth;
    return null;
}

/** A loot table as chances: each entry with its share of the total weight. */
export function lootChances(loot: readonly LootEntry[]): { drop: LootEntry['drop'], chance: number }[] {
    const total = loot.reduce((sum, entry) => sum + entry.weight, 0);
    return total > 0 ? loot.map((entry) => ({ drop: entry.drop, chance: entry.weight / total })) : [];
}

export function blockName(block: BlockId): string {
    return BLOCKS[block].name;
}
