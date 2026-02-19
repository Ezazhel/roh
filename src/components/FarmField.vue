<script setup lang="ts">
import { registerSystem, unregisterSystem } from '@/core/gameLoop';
import { farmFieldSystem } from '@/systems/FarmField';
import { onMounted, onUnmounted, ref } from 'vue';
import { usePeasantStore } from '@/stores/peasant';
import { toRowCol } from '@/utils/grid';
import ProgressBar from './ProgressBar.vue';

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
    <div class="w-full space-y-2">
        <section class="grid gap-2 place-content-center" role="grid"
        :style="{gridTemplateColumns: `repeat(${peasant.gridSize}, 128px)`, gridTemplateRows: `repeat(${peasant.gridSize}, 128px)`}"
        aria-labelledby="Farm field">
            <div v-for="(cell, cellIndex) in peasant.grid" :key="cellIndex" class="border border-gray-900 flex flex-col items-center justify-center rounded-sm" @click="handleClick(cellIndex)">
                <div class="text-sm">{{  cell?.seedId }}</div>
                <ProgressBar v-if="cell && !cell.grown" :progress="cell?.progress || 0" />
                <div v-else-if="cell && cell.grown" class="px-4 py-2 min-h-8 rounded-sm overflow-hidden text-orange-500 font-bold bg-amber-300 border border-amber-500">
                    <span class="text-xs inline-block">Harvest</span>
                </div>
            </div>
        </section>
    </div>
</template>