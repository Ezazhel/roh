import { PLANTABLE } from "@/core/data/seed";
import { defineStore } from "pinia";

interface SeedProgress {
    level: number,
    totalExp: number
}

interface State {
    progress: Record<string, SeedProgress>,
}

export const useSeedProgressStore = defineStore('seedProgress', {
    state: (): State => ({
        progress: Object.fromEntries(PLANTABLE.map((seed) => [seed.id, { level: 1, totalExp: 0 }])),
    }),
    getters: {
        getSeedLevel(state) {
            return (seedId: string): number => state.progress[seedId]?.level ?? 1;
        },
        getCurrentExp(state) {
            return (seedId: string): number => state.progress[seedId]?.totalExp ?? 0;
        },
        yieldMultiplier(state) {
            return (seedId: string): number => 1 + (state.progress[seedId]?.level ?? 0) * 0.2;
        },
    },
    actions: {
        incrementProgress(seedId: string) {
            const seed = PLANTABLE.find((seed) => seed.id === seedId);
            if (!seed) return;
            // A seed added after the save was made has no entry yet.
            const progress = (this.progress[seedId] ??= { level: 1, totalExp: 0 });
            progress.totalExp++;
            if (progress.totalExp >= seed.levelUp(progress.level)) {
                progress.level++;
                progress.totalExp = 0;
            }
        },
    },
});
