import { grow } from "@/core/peasant/farm";
import { usePeasantStore } from "@/stores/peasant";
import type { GameSystem } from "@/types/gameSystem";

/** Crops grow while the peasant is the active job. */
export const farmGrowthSystem: GameSystem = {
    id: 'farmGrowth',
    update: (deltaTime) => {
        grow(usePeasantStore().farm, deltaTime);
    },
};
