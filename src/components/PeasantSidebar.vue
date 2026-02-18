<script setup lang="ts">
import { PLANTABLE } from '@/core/data/seed';
import { usePeasantStore } from '@/stores/peasant';
import { useGameState } from '@/stores/gameState';
import { useSeedProgressStore } from '@/stores/seedProgress';
const peasant = usePeasantStore();
const gameState = useGameState();
const seedProgress = useSeedProgressStore();
</script>

<template>
<div className="flex flex-col gap-2 p-4 bg-gray-100">
    <div class="border border-gray-900 rounded-sm p-2"><span class="font-bold text-sm">Seed</span> {{ gameState.seeds }}</div>
        <button v-for="cropType in PLANTABLE" :key="cropType.name" class="bg-white-500 px-4 py-2 rounded-sm border border-gray-900 shadow hover:shadow-md transition-shadow duration-300 data-[selected=true]:bg-gray-300" @click="peasant.selectPlantable(cropType)"
        v-bind:data-selected="peasant.selectedPlantable?.id === cropType.id">
            <div class="flex gap-2 justify-between">{{ cropType.icon }} {{ cropType.name }} <span class="text-xs text-gray-500 bg-gray-200 rounded-full px-2 py-1">Lv.{{ seedProgress.getSeedLevel(cropType.id) }}</span></div>
            <div>{{ seedProgress.getCurrentExp(cropType.id) }} / {{ cropType.levelUp(seedProgress.getSeedLevel(cropType.id)) }}</div>
        </button>
    </div>
</template>