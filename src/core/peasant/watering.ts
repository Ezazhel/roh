import { WATERING_BASE, type WateringStat } from "@/core/data/watering";
import { computeStat, type Modifier } from "@/core/stats";

/** The ground of one cell. It stays when the cell is empty, so it can be watered before planting. */
export interface Soil {
    /** 0 to soilWaterMax */
    water: number;
    /** Reached soilWaterMax and has not fully dried since */
    wet: boolean;
}

/** Equipment: only its content is state, its stats come from modifiers. */
export interface WateringCan {
    water: number;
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
    return { water: 0, wet: false };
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
    const fromCan = stats.waterCanConsumption > 0 ? can.water / stats.waterCanConsumption : Infinity;
    const wetness = Math.min(stats.waterCanWetAmount, fromCan, stats.soilWaterMax - soil.water);
    if (wetness <= 0) return;
    soil.water += wetness;
    can.water = Math.max(0, can.water - wetness * stats.waterCanConsumption);
    // The epsilon absorbs the rounding of many small steps.
    if (soil.water >= stats.soilWaterMax - 1e-9) {
        soil.water = stats.soilWaterMax;
        soil.wet = true;
    }
}

/** Every soil loses wetness; a soil stops being wet once fully dry. */
export function drySoil(soils: Soil[], deltaTime: number, stats: WateringStats) {
    for (const soil of soils) {
        soil.water = Math.max(0, soil.water - stats.soilDryRate * deltaTime);
        if (soil.water === 0) soil.wet = false;
    }
}

export function refillCan(can: WateringCan, stats: WateringStats) {
    can.water = Math.min(can.water + stats.waterCanRefill, stats.waterCanMax);
}

/** Growth speed multiplier of a seed on this soil. */
export function soilGrowthSpeed(soil: Soil | undefined, stats: WateringStats): number {
    return soil?.wet ? 1 + stats.wetSoilGains : 1;
}
