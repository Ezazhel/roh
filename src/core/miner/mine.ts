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
    /** Damage the block can still take */
    hp: number;
    /** 0 to 1: the swing toward the next hit */
    hitProgress: number;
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
    /** Energy spent by each hit */
    hitEnergy: number;
    /** Chance that a hit deals double damage */
    luckyHitChance: number;
    /** Chance that a broken block gives twice its loot */
    doubleLootChance: number;
    /** From the pickaxe: damage per hit */
    damage: number;
    /** From the pickaxe: seconds between two hits */
    hitTime: number;
}

/** Stats that upgrades and meals change; damage and hit time come from the pickaxe. */
export type MinerStat = 'energyMax' | 'energyRegen' | 'hitEnergy' | 'luckyHitChance' | 'doubleLootChance';

export const BASE_MINER_STATS: Record<MinerStat, number> = {
    energyMax: 5,
    energyRegen: 0.5,
    hitEnergy: 1,
    luckyHitChance: 0,
    doubleLootChance: 0,
};

export type MoveResult = 'moved' | 'mining' | 'blocked' | 'tired' | 'busy';

/** One blow of the pickaxe. */
export interface Hit {
    damage: number;
    lucky: boolean;
}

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
export function tryMove(mine: Mine, dx: number, dy: number, hitEnergy = BASE_MINER_STATS.hitEnergy): MoveResult {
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
    if (mine.energy < hitEnergy) return 'tired';
    mine.action = { x, y, hp: BLOCKS[block].hp, hitProgress: 0 };
    return 'mining';
}

/** A block the miner just broke; depth 1 is the first row under the surface. */
export interface BrokenBlock {
    block: BlockId;
    depth: number;
}

/** What happened during one update of the mine. */
export interface MineStep {
    hits: Hit[];
    broken: BrokenBlock | null;
    /** The miner stopped hitting: not enough energy for the next blow */
    tired: boolean;
}

/** One blow on the block being mined. @returns The block if it broke */
function strike(mine: Mine, stats: MinerStats, resources: Record<MinedResource, number>, step: MineStep): BrokenBlock | null {
    const action = mine.action!;
    if (mine.energy < stats.hitEnergy) {
        mine.action = null;
        step.tired = true;
        return null;
    }
    mine.energy -= stats.hitEnergy;
    const lucky = nextRandom(mine.rng) < stats.luckyHitChance;
    const damage = stats.damage * (lucky ? 2 : 1);
    step.hits.push({ damage, lucky });
    action.hp -= damage;
    if (action.hp > 0) return null;

    const { x, y } = action;
    const blockId = blockAt(mine, x, y) ?? 'empty';
    const block = BLOCKS[blockId];
    mine.action = null;
    mine.rows[y]![x] = 'empty';
    if (block.drop) resources[block.drop]++;
    enter(mine, x, y);
    return { block: blockId, depth: y + 1 };
}

/**
 * The pickaxe hits at its pace while a block is being mined; energy regenerates only at the surface.
 */
export function updateMine(mine: Mine, deltaTime: number, stats: MinerStats, resources: Record<MinedResource, number>): MineStep {
    const step: MineStep = { hits: [], broken: null, tired: false };
    // A save from before hits had a timed action: drop it, the player walks in again.
    if (mine.action && typeof mine.action.hp !== 'number') mine.action = null;
    if (mine.action) {
        mine.action.hitProgress += deltaTime / Math.max(stats.hitTime, 0.01);
        while (mine.action && mine.action.hitProgress >= 1) {
            mine.action.hitProgress -= 1;
            step.broken = strike(mine, stats, resources, step);
        }
    } else if (isAtSurface(mine)) {
        mine.energy += stats.energyRegen * deltaTime;
    }
    mine.energy = Math.min(Math.max(mine.energy, 0), stats.energyMax);
    return step;
}

/** Leaves the mine, back to the surface; the next expedition gets a new mine. */
export function exitMine(mine: Mine) {
    resetExpedition(mine);
}
