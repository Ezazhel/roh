import { gameBus } from "@/core/bus";
import { revealUpgrades } from "@/core/peasant/upgrades";
import { usePeasantStore } from "@/stores/peasant";

function revealFarmUpgrades() {
    const farm = usePeasantStore().farm;
    revealUpgrades(farm.upgrades, farm.revealedUpgrades);
}

/**
 * Unlocks react to events rather than running every tick.
 * Call after loading, so saves already past a requirement reveal it at once.
 */
export function startUnlocks() {
    revealFarmUpgrades();
    gameBus.on('upgradeBought', revealFarmUpgrades);
}
