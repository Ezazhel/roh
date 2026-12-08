import { defineStore } from "pinia";

export const useResourcesStore = defineStore('resources', {
    state: () => ({
        seeds: 4,
        dirt: 0,
        stone: 0,
        ore: 0,
    }),
});
