import { defineStore } from "pinia";
import { getSeed } from "@/core/data/seeds";
import { createFarm, farmModifiers, harvest, masteryLevel, plant, discoverSeed, type Farm, type HarvestResult } from "@/core/peasant/farm";
import { obtainWateringCan, pour, refillCan, wateringStats, type WateringStats } from "@/core/peasant/watering";
import { buyUpgrade, upgradeLevel } from "@/core/upgrades";
import { gameBus } from "@/core/bus";
import { chaseCrow, crowOn, startEvent } from "@/core/peasant/events";
import { claimOrder, rerollOrder } from "@/core/orders";
import { farmOrders } from "@/core/peasant/orders";
import type { FarmEventId } from "@/core/data/events";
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
    getters: {
        wateringStats: (state): WateringStats => wateringStats(farmModifiers(state.farm)),
    },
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
            if (crowOn(this.farm, index)) return null; // the click chases the crow (chaseCrow)
            const cell = this.farm.grid[index];
            if (cell?.grown) {
                const levelBefore = masteryLevel(this.farm, cell.seedId);
                const result = harvest(this.farm, wallet, index);
                if (result) gameBus.emit('cropHarvested', result);
                const seed = getSeed(cell.seedId);
                const levelAfter = masteryLevel(this.farm, cell.seedId);
                for (const milestone of seed?.milestones ?? []) {
                    if (milestone.level > levelBefore && milestone.level <= levelAfter) {
                        gameBus.emit('milestoneReached', { title: `Graine ${seed!.name} niv. ${milestone.level}`, description: milestone.description });
                    }
                }
                return result;
            }
            if (!cell && this.selectedSeedId) plant(this.farm, wallet, index, this.selectedSeedId);
            return null;
        },
        /** @returns The seeds earned, 0 when there was no crow on that cell */
        chaseCrow(index: number): number {
            if (useDynastyStore().activeJob !== 'peasant') return 0;
            return chaseCrow(this.farm, useResourcesStore(), index);
        },
        claimOrder(id: number) {
            return claimOrder(this.farm, useResourcesStore(), id, farmOrders(this.farm.unlocked));
        },
        rerollOrder(id: number) {
            return rerollOrder(this.farm, id, farmOrders(this.farm.unlocked));
        },
        /** Starts an event at once (testing and future triggers). */
        startEvent(id: FarmEventId) {
            return startEvent(this.farm, id);
        },
        buyUpgrade(upgradeId: string) {
            if (!buyUpgrade(this.farm.upgrades, useResourcesStore(), upgradeId)) return;
            gameBus.emit('upgradeBought', { id: upgradeId, level: upgradeLevel(this.farm.upgrades, upgradeId) });
        },
        /** One stroke of the watering can over a cell. */
        water(index: number) {
            const soil = this.farm.soil[index];
            if (!soil || useDynastyStore().activeJob !== 'peasant') return;
            pour(soil, this.farm.wateringCan, this.wateringStats);
        },
        /** Given by the blacksmith (not built yet). */
        obtainWateringCan() {
            if (this.farm.wateringCan.owned) return;
            obtainWateringCan(this.farm.wateringCan, this.wateringStats);
            gameBus.emit('equipmentObtained', { id: 'wateringCan' });
        },
        refillCan() {
            if (useDynastyStore().activeJob !== 'peasant') return;
            refillCan(this.farm.wateringCan, this.wateringStats);
        },
        discoverSeed(seedId: string) {
            return discoverSeed(this.farm, seedId);
        },
    },
});
