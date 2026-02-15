<script setup lang="ts">
import { registerSystem } from '@/core/gameLoop';
import type { GameSystem } from '@/types/gameSystem';
import { onMounted, ref } from 'vue';

const CROPS: {name:string, icon:string}[] = [
    {
        name: 'Wheat',
        icon: '🌾',
    },
    {
        name: 'Water',
        icon: '🌊',
    },
]
const GRID_SIZE = 3;

const grid = ref<Array<Array<string>>>(Array.from({ length: GRID_SIZE }, () => Array.from({ length: GRID_SIZE }, () => '')));
const selectedCrop = ref<string | null>(null)
    const wheat = ref(0);
    const plantCrop = (row:number, cell:number) => {
    const gridValue = grid.value;
    if(!gridValue[row] || selectedCrop.value == null){
        return;
    }
    if(gridValue[row][cell] !== '') {
        return;
    }
    gridValue[row][cell] = selectedCrop.value;
}

const farmFieldSystem: GameSystem = {
    update: (deltaTime: number) => {
        wheat.value += deltaTime;
    }
}

onMounted(() => {
    registerSystem(farmFieldSystem);
})
</script>

<template>
    {{ selectedCrop }} {{ wheat }}
    <div className="flex gap-4 mb-4">
        <button v-for="cropType in CROPS" :key="cropType.name" class="bg-blue-500 text-white px-4 py-2 rounded-sm" @click="selectedCrop = cropType.name">
            {{ cropType.icon }} {{ cropType.name }}
        </button>
    </div>
    <div class="w-fit space-y-2">
        <ul v-for="(row, rowIndex) in grid" :key="rowIndex" class="flex flex-wrap gap-2 list-none">
            <li v-for="(cell, cellIndex) in row" :key="cellIndex" class="border border-gray-900 w-32 h-32 flex flex-col items-center justify-center rounded-sm" @click="plantCrop(rowIndex, cellIndex)">
                {{  cell }}
            </li>
        </ul>
    </div>
</template>