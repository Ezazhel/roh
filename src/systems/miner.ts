import { digest } from "@/core/miner/food";
import { updateMine } from "@/core/miner/mine";
import { useDynastyStore } from "@/stores/dynasty";
import { useMinerStore } from "@/stores/miner";
import { useResourcesStore } from "@/stores/resources";
import type { GameSystem } from "@/types/gameSystem";
import { gameBus } from "@/core/bus";

export const minerSystem: GameSystem = {
    id: 'miner',
    update: (deltaTime) => {
        if (!useDynastyStore().isUnlocked('miner')) return;
        const miner = useMinerStore();
        digest(miner.diet, deltaTime);
        const broken = updateMine(miner.mine, deltaTime, miner.stats, useResourcesStore());
        if (broken) gameBus.emit('blockMined', broken);
    },
};
