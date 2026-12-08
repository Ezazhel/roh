import { grow, passiveSeedsPerSecond } from "@/core/peasant/farm";
import { useDynastyStore } from "@/stores/dynasty";
import { usePeasantStore } from "@/stores/peasant";
import { useResourcesStore } from "@/stores/resources";
import type { GameSystem } from "@/types/gameSystem";

/**
 * Active peasant: crops grow and wait for the player.
 * Passive peasant: the grid is frozen and a small counter produces seeds from mastery.
 */
export const farmSystem: GameSystem = {
    id: 'farm',
    update: (deltaTime) => {
        const farm = usePeasantStore().farm;
        if (useDynastyStore().activeJob === 'peasant') {
            grow(farm, deltaTime);
        } else {
            useResourcesStore().seeds += passiveSeedsPerSecond(farm) * deltaTime;
        }
    },
};
