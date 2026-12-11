import { defineStore } from "pinia";
import { createFarm, harvest, plant, unlockSeed, type Farm, type HarvestResult } from "@/core/peasant/farm";
import { buyUpgrade } from "@/core/peasant/upgrades";
import { useDynastyStore } from "./dynasty";
import { useResourcesStore } from "./resources";

interface State {
    farm: Farm;
    selectedSeedId: string | null;
}

/** Holds the farm; every rule lives in core/peasant. */
export const usePeasantStore = defineStore('peasant', {
    state: (): State => ({
        farm: createFarm(2),
        selectedSeedId: 'A',
    }),
    actions: {
        selectSeed(seedId: string) {
            this.selectedSeedId = this.selectedSeedId === seedId ? null : seedId;
        },
        /**
         * A click on a cell: harvest it when grown, plant the selected seed when empty. Never both.
         * @returns The harvest, null when the click planted or did nothing
         */
        useCell(index: number): HarvestResult | null {
            if (useDynastyStore().activeJob !== 'peasant') return null; // a passive farm is frozen
            const wallet = useResourcesStore();
            const cell = this.farm.grid[index];
            if (cell?.grown) return harvest(this.farm, wallet, index);
            if (!cell && this.selectedSeedId) plant(this.farm, wallet, index, this.selectedSeedId);
            return null;
        },
        buyUpgrade(upgradeId: string) {
            buyUpgrade(this.farm.upgrades, useResourcesStore(), upgradeId);
        },
        unlockSeed(seedId: string) {
            unlockSeed(this.farm, useResourcesStore(), seedId);
        },
    },
});
