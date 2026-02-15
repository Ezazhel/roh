<script setup lang="ts">
import { PLANTABLE } from '@/core/data/seed';
import { registerSystem, unregisterSystem } from '@/core/gameLoop';
import { farmFieldSystem } from '@/systems/FarmField';
import { onMounted, onUnmounted, ref } from 'vue';
import { usePeasant } from '@/stores/peasant';

const peasant = usePeasant();

onMounted(() => {
    registerSystem(farmFieldSystem);
})
onUnmounted(() => {
    unregisterSystem(farmFieldSystem);
})

</script>

<template>
    {{ peasant.selectedPlantable }} {{ peasant.grid }}
    <div className="flex gap-4 mb-4">
        <button v-for="cropType in PLANTABLE" :key="cropType.name" class="bg-blue-500 text-white px-4 py-2 rounded-sm" @click="peasant.selectPlantable(cropType)">
            {{ cropType.icon }} {{ cropType.name }}
        </button>
    </div>
    <div class="w-fit space-y-2">
        <section class="grid gap-2" role="grid"
        :style="{gridTemplateColumns: `repeat(${peasant.gridSize}, 256px)`, gridTemplateRows: `repeat(${peasant.gridSize}, 256px)`}"
        aria-labelledby="Farm field">
            <li v-for="(cell, cellIndex) in peasant.grid" :key="cellIndex" class="border border-gray-900 flex flex-col items-center justify-center rounded-sm" @click="peasant.plant(cellIndex)">
                {{  cell?.seedId }}
            </li>
        </section>
    </div>
</template>