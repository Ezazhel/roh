<script setup lang="ts">
import { PLANTABLE } from '@/core/data/seed';
import { registerSystem, unregisterSystem } from '@/core/gameLoop';
import { farmFieldSystem } from '@/systems/FarmField';
import { onMounted, onUnmounted, ref } from 'vue';
import { usePeasantStore } from '@/stores/peasant';
import { toRowCol } from '@/utils/grid';

const peasant = usePeasantStore();
const handleClick = (cellIndex: number) => {
    const cell = peasant.grid[cellIndex];
    if(cell?.grown) {
        const [row, column] = toRowCol(peasant.gridSize, cellIndex);
        peasant.harvest(row, column);
    }
    if(peasant.selectedPlantable) {
        peasant.plant(cellIndex);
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
                <div v-if="!cell?.grown" class="w-1/2 h-4 rounded-sm overflow-hidden border border-gray-300">
                    <div class="bg-green-500 h-8 w-0 transition-width ease-in-out" :style="{width: `${cell?.grown ? 100 : (cell?.progress || 0) * 100}%`}"></div>
                </div>
                <div v-else class="px-4 py-2 min-h-8 rounded-sm overflow-hidden text-orange-500 font-bold bg-amber-300 border border-amber-500">
                    <span class="text-xs inline-block">Harvest</span>
                </div>
            </div>
        </section>
    </div>
</template>