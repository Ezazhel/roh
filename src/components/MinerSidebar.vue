<script setup lang="ts">
import { BLOCKS } from '@/core/data/blocks';
import { isAtSurface } from '@/core/miner/mine';
import { useMinerStore } from '@/stores/miner';
import ProgressBar from './ProgressBar.vue';

const miner = useMinerStore();
const minedBlocks = [BLOCKS.dirt, BLOCKS.rock, BLOCKS.hardRock];
</script>

<template>
    <aside class="flex flex-col gap-2 p-4 bg-gray-100 min-h-full text-sm">
        <div class="rounded-sm border border-gray-900 bg-white p-2 flex flex-col gap-1">
            <div class="flex justify-between">
                <b>Énergie</b>
                <span>{{ miner.mine.energy.toFixed(1) }} / {{ miner.stats.energyMax.toFixed(0) }}</span>
            </div>
            <ProgressBar :progress="miner.mine.energy / miner.stats.energyMax" />
            <span class="text-xs text-gray-600">
                +{{ miner.stats.energyRegen.toFixed(1) }}/s, seulement à la surface
            </span>
        </div>
        <div class="rounded-sm border border-gray-900 bg-white p-2">
            <div><b>Profondeur</b> {{ miner.mine.player.y + 1 }}</div>
            <div class="text-xs text-gray-600">Record de l'expédition : {{ miner.mine.deepest }}</div>
        </div>
        <button class="px-3 py-2 rounded-sm font-bold bg-sky-200 border border-sky-500 disabled:opacity-50"
            :disabled="isAtSurface(miner.mine)" @click="miner.climbUp()">
            Remonter
            <span class="block text-xs font-normal">La mine change à chaque expédition</span>
        </button>
        <div class="rounded-sm border border-gray-300 bg-white p-2 text-xs flex flex-col gap-1">
            <div v-for="block in minedBlocks" :key="block.id" class="flex items-center gap-2">
                <span class="inline-block w-3 h-3 rounded-xs" :style="{ background: block.color }" />
                {{ block.name }} : {{ block.energy }} énergie
            </div>
        </div>
    </aside>
</template>
