import { farmModifiers, grow } from "@/core/peasant/farm";
import { drySoil, wateringStats } from "@/core/peasant/watering";
import { useDynastyStore } from "@/stores/dynasty";
import { usePeasantStore } from "@/stores/peasant";
import type { GameSystem } from "@/types/gameSystem";
import { isCatchingUp } from "@/core/gameLoop";

/**
 * Active peasant: crops grow (faster on wet soil) and soils dry. Watering is a player action
 * (peasant.water), not a tick. Once the peasant hands over, the farm rests: frozen.
 */
export const farmSystem: GameSystem = {
    id: 'farm',
    update: (deltaTime) => {
        if (useDynastyStore().activeJob !== 'peasant') return;
        const farm = usePeasantStore().farm;
        grow(farm, deltaTime, isCatchingUp());
        drySoil(farm.soil, deltaTime, wateringStats(farmModifiers(farm)));
    },
};
