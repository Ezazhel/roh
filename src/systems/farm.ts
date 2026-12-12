import { farmModifiers, grow } from "@/core/peasant/farm";
import { drySoil, wateringStats } from "@/core/peasant/watering";
import { updateEvents } from "@/core/peasant/events";
import { updateOrders } from "@/core/peasant/orders";
import { useDynastyStore } from "@/stores/dynasty";
import { usePeasantStore } from "@/stores/peasant";
import type { GameSystem } from "@/types/gameSystem";
import { isCatchingUp } from "@/core/gameLoop";

/**
 * Active peasant: random events, crops grow (faster on wet soil), soils dry. Watering is a player action
 * (peasant.water), not a tick. Once the peasant hands over, the farm rests: frozen.
 */
export const farmSystem: GameSystem = {
    id: 'farm',
    update: (deltaTime) => {
        if (useDynastyStore().activeJob !== 'peasant') return;
        const farm = usePeasantStore().farm;
        const offline = isCatchingUp();
        const stats = wateringStats(farmModifiers(farm));
        // Random events need the player: they wait while an absence is replayed.
        if (!offline) updateEvents(farm, deltaTime, stats.soilWaterMax, (index) => (farm.grid[index] = null));
        updateOrders(farm, deltaTime);
        grow(farm, deltaTime, offline);
        drySoil(farm.soil, deltaTime, stats);
    },
};
