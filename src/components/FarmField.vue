<script setup lang="ts">
import { PLANTABLE } from '@/core/data/seed';
import { registerSystem, unregisterSystem } from '@/core/gameLoop';
import { farmFieldSystem } from '@/systems/FarmField';
import { onMounted, onUnmounted, ref } from 'vue';
import { usePeasantStore } from '@/stores/peasant';
import { toRowCol } from '@/utils/grid';
import { useGameState } from '@/stores/gameState';

const peasant = usePeasantStore();
const gameState = useGameState();
const handleClick = (cellIndex: number) => {
    const cell = peasant.grid[cellIndex];
    if(cell?.grown) {
        const seed = PLANTABLE.find((seed) => seed.id === cell?.seedId);
        const [row, column] = toRowCol(peasant.gridSize, cellIndex);
        peasant.harvest(row, column);
        gameState.seeds += seed?.harvestYield || 0;
    }
    if(peasant.selectedPlantable) {
        if(gameState.seeds < peasant.selectedPlantable?.cost || 0) return;
        peasant.plant(cellIndex);
        gameState.seeds -= peasant.selectedPlantable?.cost || 0;
    }
    return;
}
onMounted(() => {
    registerSystem(farmFieldSystem);
})
onUnmounted(() => {
    unregisterSystem(farmFieldSystem);
})

</script>

<template>
    <div class="w-fit space-y-2">
        {{ peasant.selectedPlantable }} {{ peasant.grid }}
        <section class="grid gap-2" role="grid"
        :style="{gridTemplateColumns: `repeat(${peasant.gridSize}, 256px)`, gridTemplateRows: `repeat(${peasant.gridSize}, 256px)`}"
        aria-labelledby="Farm field">
            <div v-for="(cell, cellIndex) in peasant.grid" :key="cellIndex" class="border border-gray-900 flex flex-col items-center justify-center rounded-sm" @click="handleClick(cellIndex)">
                <div class="text-sm">{{  cell?.seedId }}</div>
                <div class="w-full h-8 rounded-sm overflow-hidden">
                    <div class="bg-green-500 h-8 w-0 transition-width ease-in-out" :style="{width: `${cell?.grown ? 100 : (cell?.progress || 0) * 100}%`}"></div>
                </div>
            </div>
        </section>
    </div>
</template>