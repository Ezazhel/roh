import { defineStore } from "pinia";
import { activeJob, advanceGeneration, canAdvance, createDynasty, isUnlocked, type Dynasty, type JobId } from "@/core/generation";
import { usePeasantStore } from "./peasant";
import { useResourcesStore } from "./resources";

export const useDynastyStore = defineStore('dynasty', {
    state: (): { dynasty: Dynasty } => ({
        dynasty: createDynasty(),
    }),
    getters: {
        activeJob: (state): JobId => activeJob(state.dynasty),
        isUnlocked: (state) => (job: JobId) => isUnlocked(state.dynasty, job),
        canAdvance(state): boolean {
            return canAdvance(state.dynasty, useResourcesStore());
        },
    },
    actions: {
        advanceGeneration() {
            return advanceGeneration(this.dynasty, useResourcesStore(), usePeasantStore().farm);
        },
    },
});
