import { PLANTABLE } from "@/core/data/seed";
import { defineStore } from "pinia";

interface SeedProgress {
    level: number,
    totalExp: number
}

export const useSeedProgressStore = defineStore('seedProgress', {
    state: () => ({
        progress: PLANTABLE.reduce<Record<string, SeedProgress>>((acc, seed) => {
            acc[seed.id] = { level: 1, totalExp: 0 };
            return acc;
        }, {})
    }),

    getters: {
        getSeedLevel(seedId:string) {
            return this.progress[seedId]?.level || 1;
        },
        getCurrentExp(seedId:string) {
            return this.progress[seedId]?.totalExp || 0;
        },
        yieldMultiplier(seedId:string) {
            return 1 + (this.progress[seedId]?.level || 0) * 0.2;
        },
    },
    
    actions: {
        incrementProgress(seedId:string) {
            const progress = this.progress[seedId];
            if(!progress) return;
            progress.totalExp++;
        },
    },
});