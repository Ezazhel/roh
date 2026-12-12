import { WATERING_BASE, type WateringStat } from "@/core/data/watering";
import { computeStat, type Modifier } from "@/core/stats";

/**
 * dry: keeps whatever water it got, until it is full.
 * wet: became full; loses water every second, back to dry once empty.
 */
export type SoilState = 'dry' | 'wet';

/** The ground of one cell. It stays when the cell is empty, so it can be watered before planting. */
export interface Soil {
    /** 0 to soilWaterMax */
    water: number;
    state: SoilState;
}

/** Equipment: only its content is state, its stats come from modifiers. */
export interface WateringCan {
    /** Not owned at the start: the blacksmith gives it */
    owned: boolean;
    water: number;
}

/** The can, given full. */
export function obtainWateringCan(can: WateringCan, stats: WateringStats) {
    can.owned = true;
    can.water = stats.waterCanMax;
}

export type WateringStats = Record<WateringStat, number>;

/** Can and soil stats once every modifier (upgrades, milestones, blacksmith later) is applied. */
export function wateringStats(modifiers: readonly Modifier[]): WateringStats {
    const stats = {} as WateringStats;
    for (const stat of Object.keys(WATERING_BASE) as WateringStat[]) {
        stats[stat] = Math.max(0, computeStat(WATERING_BASE[stat], stat, modifiers));
    }
    return stats;
}

export function newSoil(): Soil {
    return { water: 0, state: 'dry' };
}

export function isWet(soil: Soil | undefined): boolean {
    return soil?.state === 'wet';
}

/** Seconds a full soil takes to dry. */
export function dryingTime(stats: WateringStats): number {
    return stats.soilDryRate > 0 ? stats.soilWaterMax / stats.soilDryRate : Infinity;
}

/**
 * One stroke of the can over a soil (the player's hand moved over the cell). Limited by the
 * water left in the can and the room left in the soil. Wet soil can be topped up any time.
 */
export function pour(soil: Soil, can: WateringCan, stats: WateringStats) {
    if (!can.owned) return;
    const fromCan = stats.waterCanConsumption > 0 ? can.water / stats.waterCanConsumption : Infinity;
    const wetness = Math.min(stats.waterCanWetAmount, fromCan, stats.soilWaterMax - soil.water);
    if (wetness <= 0) return;
    soil.water += wetness;
    can.water = Math.max(0, can.water - wetness * stats.waterCanConsumption);
    // The epsilon absorbs the rounding of many small steps.
    if (soil.water >= stats.soilWaterMax - 1e-9) {
        soil.water = stats.soilWaterMax;
        soil.state = 'wet';
    }
}

/** Only wet soil loses water; once empty it is dry again. Dry soil keeps its water. */
export function drySoil(soils: Soil[], deltaTime: number, stats: WateringStats) {
    for (const soil of soils) {
        if (soil.state !== 'wet') continue;
        soil.water = Math.max(0, soil.water - stats.soilDryRate * deltaTime);
        if (soil.water === 0) soil.state = 'dry';
    }
}

export function refillCan(can: WateringCan, stats: WateringStats) {
    if (!can.owned) return;
    can.water = Math.min(can.water + stats.waterCanRefill, stats.waterCanMax);
}

/** Growth time multiplier on this soil: 0.75 on wet soil by default. Never below 10 %. */
export function soilGrowthTimeFactor(soil: Soil | undefined, stats: WateringStats): number {
    return isWet(soil) ? Math.max(0.1, 1 - stats.wetSoilGrowthTime) : 1;
}

/** Seeds added to a harvest on this soil: +1 on wet soil by default. */
export function soilYieldBonus(soil: Soil | undefined, stats: WateringStats): number {
    return isWet(soil) ? stats.wetSoilYield : 0;
}

/**
 * Saves from before the soil state: `wet: boolean` becomes `state`.
 * Soil arrays from a save replace the default ones whole, so they are repaired on load.
 */
export function repairSoil(soils: (Soil & { wet?: boolean })[]) {
    for (const soil of soils) {
        if (soil.state !== 'wet' && soil.state !== 'dry') soil.state = soil.wet ? 'wet' : 'dry';
        delete soil.wet;
    }
}
