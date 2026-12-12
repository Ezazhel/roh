import { BLOCKS, type BlockId, type MinedResource } from "@/core/data/blocks";
import { createRng, nextRandom, type Rng } from "@/core/rng";

export const MINE_WIDTH = 9;
/** The surface row, above the first underground row (y = 0). */
export const SURFACE_Y = -1;
/** Rows generated below the player, so the view never reaches the end. */
const ROWS_AHEAD = 14;

export interface MiningAction {
    x: number;
    y: number;
    /** 0 to 1 */
    progress: number;
}

export interface Mine {
    width: number;
    /** rows[y][x], y = 0 is the first row under the surface */
    rows: BlockId[][];
    player: { x: number; y: number };
    action: MiningAction | null;
    energy: number;
    /** Deepest row reached in this expedition */
    deepest: number;
    rng: Rng;
}

export interface MinerStats {
    energyMax: number;
    /** Energy per second, only at the surface */
    energyRegen: number;
    miningSpeed: number;
}

export const BASE_MINER_STATS: MinerStats = { energyMax: 5, energyRegen: 0.5, miningSpeed: 1 };

export type MoveResult = 'moved' | 'mining' | 'blocked' | 'tired' | 'busy';

function pickBlock(depth: number, rng: Rng): BlockId {
    const hardChance = Math.min(0.03 + depth * 0.015, 0.35);
    const rockChance = Math.min(0.15 + depth * 0.02, 0.45);
    const roll = nextRandom(rng);
    if (roll < hardChance) return 'hardRock';
    if (roll < hardChance + rockChance) return 'rock';
    return 'dirt';
}

function ensureRows(mine: Mine, upToY: number) {
    while (mine.rows.length <= upToY) {
        const depth = mine.rows.length;
        mine.rows.push(Array.from({ length: mine.width }, () => pickBlock(depth, mine.rng)));
    }
}

function resetExpedition(mine: Mine) {
    mine.rows = [];
    mine.player = { x: Math.floor(mine.width / 2), y: SURFACE_Y };
    mine.action = null;
    mine.deepest = 0;
    ensureRows(mine, ROWS_AHEAD);
}

export function createMine(energy: number, rng: Rng = createRng()): Mine {
    const mine: Mine = { width: MINE_WIDTH, rows: [], player: { x: 0, y: SURFACE_Y }, action: null, energy, deepest: 0, rng };
    resetExpedition(mine);
    return mine;
}

/** @returns The block, 'empty' on the surface row, null outside the mine */
export function blockAt(mine: Mine, x: number, y: number): BlockId | null {
    if (x < 0 || x >= mine.width || y < SURFACE_Y) return null;
    if (y === SURFACE_Y) return 'empty';
    ensureRows(mine, y);
    return mine.rows[y]![x]!;
}

export function isAtSurface(mine: Mine): boolean {
    return mine.player.y === SURFACE_Y;
}

function enter(mine: Mine, x: number, y: number) {
    mine.player = { x, y };
    mine.deepest = Math.max(mine.deepest, mine.player.y + 1);
    ensureRows(mine, mine.player.y + ROWS_AHEAD);
}

/**
 * Moves the miner one cell, sideways or down: he never goes back up, he leaves with exitMine.
 * Walking into a block starts mining it.
 */
export function tryMove(mine: Mine, dx: number, dy: number): MoveResult {
    if (mine.action) return 'busy';
    if (dy < 0) return 'blocked';
    const x = mine.player.x + dx;
    const y = mine.player.y + dy;
    const block = blockAt(mine, x, y);
    if (block === null) return 'blocked';
    if (block === 'empty') {
        enter(mine, x, y);
        return 'moved';
    }
    if (mine.energy < BLOCKS[block].energy) return 'tired';
    mine.action = { x, y, progress: 0 };
    return 'mining';
}

/** A block the miner just broke; depth 1 is the first row under the surface. */
export interface BrokenBlock {
    block: BlockId;
    depth: number;
}

/**
 * Mining progress, then energy regeneration, which only happens at the surface.
 * @returns The block broken during this step, if any
 */
export function updateMine(mine: Mine, deltaTime: number, stats: MinerStats, resources: Record<MinedResource, number>): BrokenBlock | null {
    let broken: BrokenBlock | null = null;
    if (mine.action) {
        const { x, y } = mine.action;
        const blockId = blockAt(mine, x, y) ?? 'empty';
        const block = BLOCKS[blockId];
        mine.action.progress += (deltaTime * stats.miningSpeed) / Math.max(block.mineTime, 0.001);
        if (mine.action.progress >= 1) {
            mine.action = null;
            mine.energy -= block.energy;
            mine.rows[y]![x] = 'empty';
            if (block.drop) resources[block.drop]++;
            enter(mine, x, y);
            broken = { block: blockId, depth: y + 1 };
        }
    } else if (isAtSurface(mine)) {
        mine.energy += stats.energyRegen * deltaTime;
    }
    mine.energy = Math.min(Math.max(mine.energy, 0), stats.energyMax);
    return broken;
}

/** Leaves the mine, back to the surface; the next expedition gets a new mine. */
export function exitMine(mine: Mine) {
    resetExpedition(mine);
}
