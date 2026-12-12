import { gameBus } from "@/core/bus";
import { fillOrders, recordEvent, repairOrders } from "@/core/orders";
import { farmOrders } from "@/core/peasant/orders";
import { minerQuests } from "@/core/miner/quests";
import { usePeasantStore } from "@/stores/peasant";
import { useMinerStore } from "@/stores/miner";

/**
 * Farm orders and miner quests: one always waits on each board, and game events count toward them.
 * Call after loading, so a save without orders gets them at once.
 */
export function startOrders() {
    const farm = usePeasantStore().farm;
    repairOrders(farm);
    fillOrders(farm, farmOrders(farm.unlocked));
    fillOrders(useMinerStore().quests, minerQuests);
    gameBus.on('cropHarvested', ({ seedId }) => recordEvent(usePeasantStore().farm, { kind: 'harvest', seedId }));
    gameBus.on('blockMined', ({ block, depth }) => recordEvent(useMinerStore().quests, { kind: 'mine', block, depth }));
}
