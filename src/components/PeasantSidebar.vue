<script setup lang="ts">
import { ref } from 'vue';
import { PLANTABLE } from '@/core/data/seed';
import { usePeasantStore } from '@/stores/peasant';
import { useGameState } from '@/stores/gameState';
import { useSeedProgressStore } from '@/stores/seedProgress';
import ProgressBar from './ProgressBar.vue';
const peasant = usePeasantStore();
const gameState = useGameState();
const seedProgress = useSeedProgressStore();

const activeTab = ref<'seeds' | 'upgrade'>('seeds');
const tabs: ('seeds' | 'upgrade')[] = ['seeds', 'upgrade'];
</script>

<template>
<div class="flex h-full relative">
    <div class="flex flex-col gap-2 border-r border-gray-300 absolute -left-8 top-0 hover:-left-16 transition-all duration-300">
        <button v-for="tab of tabs" :key="tab"
                class="w-16 h-16 px-2 py-4 text-xs font-bold hover:bg-gray-200 transition-colors border border-gray-300 rounded-sm"
                    :class="activeTab === tab ? 'bg-gray-100' : 'bg-gray-50'"
                    @click="activeTab = tab"
         >{{ tab }}</button>
    </div>
    <div class="flex flex-col gap-2 p-4 bg-gray-100 flex-1 z-10">
        <div class="border border-gray-900 rounded-sm p-2"><span class="font-bold text-sm">Seed</span> {{ gameState.seeds }}</div>
        <template v-if="activeTab === 'seeds'">
            <button v-for="cropType in PLANTABLE" :key="cropType.name" class="bg-white-500 px-4 py-2 rounded-sm border border-gray-900 shadow hover:shadow-md transition-shadow duration-300 data-[selected=true]:bg-gray-300" @click="peasant.selectPlantable(cropType)"
            v-bind:data-selected="peasant.selectedPlantable?.id === cropType.id">
                <div class="flex gap-2 justify-between">{{ cropType.icon }} {{ cropType.name }} <span class="text-xs text-gray-500 bg-gray-200 rounded-full px-2 py-1">Lv.{{ seedProgress.getSeedLevel(cropType.id) }}</span></div>
                <ProgressBar :progress="seedProgress.getCurrentExp(cropType.id) / cropType.levelUp(seedProgress.getSeedLevel(cropType.id))" />
            </button>
        </template>
        <template v-else>
            <div class="text-sm font-bold">Upgrades</div>
        </template>
    </div>
</div>
</template>