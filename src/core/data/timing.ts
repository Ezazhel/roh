/** Harvested within this many seconds of ripening: "Perfect !" */
export const PERFECT_WINDOW = 0.15;
/** Harvested within this many seconds of ripening: "Good" (feedback only) */
export const GOOD_WINDOW = 1;
/** Seeds added to a perfect harvest, before a golden seed doubles it */
export const PERFECT_BONUS = 1;
/** The progress bar warns the player this many seconds before ripening */
export const RIPENING_WARNING = 1;

export type HarvestTiming = 'perfect' | 'good' | 'late';
