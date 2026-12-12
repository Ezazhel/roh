import { defineStore } from "pinia";

export const useResourcesStore = defineStore('resources', {
    state: () => ({
        seeds: 4,
        /** The miner's currency, given by every block */
        soil: 0,
        stone: 0,
        ore: 0,
        copper: 0,
    }),
});
