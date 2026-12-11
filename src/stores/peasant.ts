import { defineStore } from "pinia";
import { createFarm, harvest, plant, unlockSeed, type Farm } from "@/core/peasant/farm";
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
        /** A click on a cell: harvest it when grown, plant the selected seed when empty. Never both. */
        useCell(index: number) {
            if (useDynastyStore().activeJob !== 'peasant') return; // a passive farm is frozen
            const wallet = useResourcesStore();
            const cell = this.farm.grid[index];
            if (cell?.grown) harvest(this.farm, wallet, index);
            else if (!cell && this.selectedSeedId) plant(this.farm, wallet, index, this.selectedSeedId);
        },
        buyUpgrade(upgradeId: string) {
            buyUpgrade(this.farm.upgrades, useResourcesStore(), upgradeId);
        },
        unlockSeed(seedId: string) {
            unlockSeed(this.farm, useResourcesStore(), seedId);
        },
    },
});
