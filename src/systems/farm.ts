import { grow } from "@/core/peasant/farm";
import { useDynastyStore } from "@/stores/dynasty";
import { usePeasantStore } from "@/stores/peasant";
import type { GameSystem } from "@/types/gameSystem";

/**
 * Active peasant: crops grow and wait for the player.
 * Once the peasant hands over, the farm rests: frozen, no production.
 */
export const farmSystem: GameSystem = {
    id: 'farm',
    update: (deltaTime) => {
        if (useDynastyStore().activeJob !== 'peasant') return;
        grow(usePeasantStore().farm, deltaTime);
    },
};
