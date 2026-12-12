import { BLOCK_WEIGHTS, BLOCKS, type BlockId, type MinedResource } from "@/core/data/blocks";
import { randomInt, weightedPick } from "@/core/random";
import { createRng, nextRandom, type Rng } from "@/core/rng";

export const MINE_WIDTH = 7;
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
    /** Deepest row ever reached, across expeditions */
    bestDepth: number;
    /** What this expedition gathered, for the recap */
    expedition: ExpeditionLog;
    rng: Rng;
}

/** What an expedition gathered so far. */
export interface ExpeditionLog {
    broken: Partial<Record<BlockId, number>>;
    soil: number;
    loot: Partial<Record<MinedResource, number>>;
}

/** Shown when the miner comes out, until the player closes it. */
export interface ExpeditionRecap extends ExpeditionLog {
    deepest: number;
    /** The deepest ever, beaten on this expedition */
    newRecord: boolean;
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
    /** Cells the miner sees around him, from his lantern */
    lightRadius: number;
    /** From the pickaxe: damage per hit */
    damage: number;
    /** From the pickaxe: seconds between two hits */
    hitTime: number;
}

/** Stats that upgrades and meals change; damage and hit time come from the pickaxe. */
export type MinerStat = 'energyMax' | 'energyRegen' | 'hitEnergy' | 'luckyHitChance' | 'doubleLootChance' | 'lightRadius';

export const BASE_MINER_STATS: Record<MinerStat, number> = {
    energyMax: 5,
    energyRegen: 0.5,
    hitEnergy: 1,
    luckyHitChance: 0,
    doubleLootChance: 0,
    lightRadius: 2,
};

/** How well a cell is seen: lit, in the half-light just past the lantern, or dark. */
export type Light = 'lit' | 'dim' | 'dark';

/** The surface and dug cells are always seen; blocks only near the miner's lantern. */
export function lightAt(mine: Mine, x: number, y: number, radius: number): Light {
    if (y === SURFACE_Y || blockAt(mine, x, y) === 'empty') return 'lit';
    const distance = Math.hypot(x - mine.player.x, y - mine.player.y);
    if (distance <= radius) return 'lit';
    return distance <= radius + 1 ? 'dim' : 'dark';
}

export type MoveResult = 'moved' | 'mining' | 'blocked' | 'tired' | 'busy';

/** One blow of the pickaxe. */
export interface Hit {
    damage: number;
    lucky: boolean;
}

/** @param row 0 is the first row under the surface (depth 1) */
function pickBlock(row: number, rng: Rng): BlockId {
    const depth = row + 1;
    const entries = BLOCK_WEIGHTS.map(({ block, weight }) => ({ block, weight: weight(depth) }));
    return weightedPick(entries, rng)?.block ?? 'dirt';
}

function ensureRows(mine: Mine, upToY: number) {
    while (mine.rows.length <= upToY) {
        const depth = mine.rows.length;
        mine.rows.push(Array.from({ length: mine.width }, () => pickBlock(depth, mine.rng)));
    }
}

function resetExpedition(mine: Mine) {
    mine.width = MINE_WIDTH;
    mine.rows = [];
    mine.expedition = { broken: {}, soil: 0, loot: {} };
    mine.player = { x: Math.floor(mine.width / 2), y: SURFACE_Y };
    mine.action = null;
    mine.deepest = 0;
    ensureRows(mine, ROWS_AHEAD);
}

export function createMine(energy: number, rng: Rng = createRng()): Mine {
    const mine: Mine = {
        width: MINE_WIDTH, rows: [], player: { x: 0, y: SURFACE_Y }, action: null, energy, deepest: 0, bestDepth: 0, rng,
        expedition: { broken: {}, soil: 0, loot: {} },
    };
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

/** What a broken block gave. */
export interface Loot {
    soil: number;
    drop: { resource: MinedResource, amount: number } | null;
    /** The double loot chance hit: soil and drop are already doubled */
    doubled: boolean;
}

/** A block the miner just broke; depth 1 is the first row under the surface. */
export interface BrokenBlock {
    block: BlockId;
    depth: number;
    loot: Loot;
}

/** Soil in the block's range plus one roll on its loot table, all doubled on a lucky roll. */
export function rollLoot(blockId: BlockId, doubleLootChance: number, rng: Rng): Loot {
    const block = BLOCKS[blockId];
    const factor = nextRandom(rng) < doubleLootChance ? 2 : 1;
    const drop = weightedPick(block.loot, rng)?.drop ?? null;
    return {
        soil: randomInt(block.soil[0], block.soil[1], rng) * factor,
        drop: drop && { resource: drop.resource, amount: drop.amount * factor },
        doubled: factor === 2,
    };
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
    mine.action = null;
    mine.rows[y]![x] = 'empty';
    const loot = rollLoot(blockId, stats.doubleLootChance, mine.rng);
    resources.soil += loot.soil;
    if (loot.drop) resources[loot.drop.resource] += loot.drop.amount;
    const log = mine.expedition;
    log.broken[blockId] = (log.broken[blockId] ?? 0) + 1;
    log.soil += loot.soil;
    if (loot.drop) log.loot[loot.drop.resource] = (log.loot[loot.drop.resource] ?? 0) + loot.drop.amount;
    enter(mine, x, y);
    return { block: blockId, depth: y + 1, loot };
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

/**
 * Takes the elevator from the surface down to `depth`: the shaft above is dug, at no energy cost.
 * @returns false when the miner is not at the surface
 */
export function rideElevator(mine: Mine, depth: number): boolean {
    if (!isAtSurface(mine) || mine.action || depth < 1) return false;
    const { x } = mine.player;
    ensureRows(mine, depth - 1);
    for (let y = 0; y < depth; y++) mine.rows[y]![x] = 'empty';
    enter(mine, x, depth - 1);
    return true;
}

/**
 * Leaves the mine, back to the surface; the next expedition gets a new mine.
 * @returns What the expedition gathered
 */
export function exitMine(mine: Mine): ExpeditionRecap {
    const newRecord = mine.deepest > mine.bestDepth;
    mine.bestDepth = Math.max(mine.bestDepth, mine.deepest);
    const recap: ExpeditionRecap = { ...mine.expedition, deepest: mine.deepest, newRecord };
    resetExpedition(mine);
    return recap;
}

/** A mine saved with another width, or before the expedition log, restarts at the surface. */
export function repairMine(mine: Mine) {
    mine.bestDepth ??= mine.deepest;
    if (mine.width !== MINE_WIDTH || !mine.expedition) resetExpedition(mine);
}
