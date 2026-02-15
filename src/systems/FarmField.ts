import type { GameSystem } from "@/types/gameSystem";

export const farmFieldSystem: GameSystem = {
    update: (deltaTime: number) => {
        console.log(deltaTime);
    }
}