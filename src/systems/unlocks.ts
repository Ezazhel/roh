import { gameBus, type EquipmentId } from "@/core/bus";
import { revealUpgrades } from "@/core/peasant/upgrades";
import { usePeasantStore } from "@/stores/peasant";
import { useMinerStore } from "@/stores/miner";
import { rollSeedDiscovery } from "@/core/peasant/farm";

function revealFarmUpgrades() {
    const farm = usePeasantStore().farm;
    const equipment: EquipmentId[] = farm.wateringCan.owned ? ['wateringCan'] : [];
    revealUpgrades({ levels: farm.upgrades, equipment }, farm.revealedUpgrades);
}

/**
 * Unlocks react to events rather than running every tick.
 * Call after loading, so saves already past a requirement reveal it at once.
 */
export function startUnlocks() {
    revealFarmUpgrades();
    gameBus.on('upgradeBought', revealFarmUpgrades);
    gameBus.on('equipmentObtained', revealFarmUpgrades);

    // Digging may turn up a seed the peasant does not know yet.
    gameBus.on('blockMined', ({ block, depth }) => {
        const seedId = rollSeedDiscovery(usePeasantStore().farm, block, depth, useMinerStore().mine.rng);
        if (seedId && usePeasantStore().discoverSeed(seedId)) gameBus.emit('seedDiscovered', { seedId });
    });
}
