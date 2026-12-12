import { digest } from "@/core/miner/food";
import { updateMine } from "@/core/miner/mine";
import { useDynastyStore } from "@/stores/dynasty";
import { useMinerStore } from "@/stores/miner";
import { useResourcesStore } from "@/stores/resources";
import type { GameSystem } from "@/types/gameSystem";
import { gameBus } from "@/core/bus";
import { updateOrders } from "@/core/orders";

export const minerSystem: GameSystem = {
    id: 'miner',
    update: (deltaTime) => {
        if (!useDynastyStore().isUnlocked('miner')) return;
        const miner = useMinerStore();
        digest(miner.diet, deltaTime);
        updateOrders(miner.quests, deltaTime);
        const step = updateMine(miner.mine, deltaTime, miner.stats, useResourcesStore());
        for (const hit of step.hits) gameBus.emit('pickaxeHit', hit);
        if (step.broken) gameBus.emit('blockMined', step.broken);
        if (step.tired) gameBus.emit('minerTired', {});
    },
};
