import { gameBus } from "@/core/bus";
import { fillOrders, recordHarvest } from "@/core/peasant/orders";
import { usePeasantStore } from "@/stores/peasant";

/**
 * Village orders: one always waits, and every harvest counts toward it.
 * Call after loading, so a save without orders gets one at once.
 */
export function startOrders() {
    fillOrders(usePeasantStore().farm);
    gameBus.on('cropHarvested', ({ seedId }) => recordHarvest(usePeasantStore().farm, seedId));
}
