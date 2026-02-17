import { PLANTABLE } from "@/core/data/seed";
import { usePeasantStore } from "@/stores/peasant";
import type { GameSystem } from "@/types/gameSystem";

export const farmFieldSystem: GameSystem = {
    update: (deltaTime: number) => {
        const peasant = usePeasantStore();
        for(const cell of peasant.grid) {
            if(!cell?.seedId || cell.grown) continue;
            const seed = PLANTABLE.find((seed) => seed.id === cell.seedId);
            if(!seed) return;
            cell.progress += Math.min(deltaTime  / seed.growthTime, 1);
            if(cell.progress >= 1) cell.grown = true;
        };
    }
}