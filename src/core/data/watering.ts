/**
 * Base values of the watering can (equipment) and of the soil, before any modifier.
 * Upgrades, milestones and later the blacksmith change them with modifiers on the same keys.
 * 1 water poured gives 1 wetness (consumption 1).
 */
export const WATERING_BASE = {
    /** Water the can holds */
    waterCanMax: 3,
    /** Water added per click on Remplir */
    waterCanRefill: 0.15,
    /** Wetness poured per stroke over a cell: 20 strokes wet a dry soil */
    waterCanWetAmount: 0.1,
    /** Water taken from the can per point of wetness */
    waterCanConsumption: 1,
    /** Wetness a soil holds; reaching it makes the soil wet */
    soilWaterMax: 2,
    /** Wetness lost per second by wet soil: a full soil dries in 15 s. Dry soil keeps its water. */
    soilDryRate: 2 / 15,
    /** Growth time saved on wet soil: 0.25 = -25 % */
    wetSoilGrowthTime: 0.25,
    /** Seeds added to a harvest made on wet soil */
    wetSoilYield: 1,
} as const;

/**
 * Pointer distance, in CSS pixels, moved over a cell for one stroke of the can.
 * Pouring follows the hand, not the clock: hovering faster pours faster.
 * About 4 s of brisk hovering (200 px/s) wets a dry soil.
 */
export const WATER_STROKE_PX = 40;

export type WateringStat = keyof typeof WATERING_BASE;
