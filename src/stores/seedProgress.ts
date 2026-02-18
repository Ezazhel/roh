import { PLANTABLE } from "@/core/data/seed";
import { defineStore } from "pinia";

interface SeedProgress {
    level: number,
    totalExp: number
}
export const useSeedProgressStore = defineStore('seedProgress', {
    state: () => ({
            progress: new Map(PLANTABLE.map((seed) => [seed.id, { level: 1, totalExp: 0 }])),
    }),
    getters: {
        getSeedLevel(state) {
            return (seedId: string): number => state.progress.get(seedId)?.level ?? 1;
        },
        getCurrentExp(state) {
            return (seedId: string): number => state.progress.get(seedId)?.totalExp ?? 0;
        },
        yieldMultiplier(state) {
            return (seedId: string): number => 1 + (state.progress.get(seedId)?.level ?? 0) * 0.2;
        },
    },
    actions: {
        incrementProgress(seedId:string) {
            const progress = this.progress.get(seedId);
            if(!progress) return;
            progress.totalExp++;
            this.progress.set(seedId, progress);
        },
    },
});