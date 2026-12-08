<script setup lang="ts">
import { BLOCKS } from '@/core/data/blocks';
import { MEALS, milestonesReached } from '@/core/miner/food';
import { isAtSurface } from '@/core/miner/mine';
import { useResourcesStore } from '@/stores/resources';
import { useMinerStore } from '@/stores/miner';
import ProgressBar from './ProgressBar.vue';

const miner = useMinerStore();
const resources = useResourcesStore();
const buffLeft = (mealId: string) => miner.diet.buffs.find((buff) => buff.mealId === mealId)?.remaining ?? 0;
const eaten = (mealId: string) => miner.diet.eaten[mealId] ?? 0;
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
        <div class="flex flex-col gap-2">
            <b>Manger</b>
            <button v-for="meal in MEALS" :key="meal.id"
                class="flex flex-col gap-1 text-left px-3 py-2 rounded-sm border border-gray-900 bg-white disabled:opacity-50"
                :disabled="resources.seeds < meal.cost" @click="miner.eat(meal.id)">
                <span class="flex justify-between">
                    <b>{{ meal.name }}</b>
                    <span class="text-xs">{{ meal.cost }} graines</span>
                </span>
                <span class="text-xs">{{ meal.buffDescription }} pendant {{ meal.duration / 60 }} min</span>
                <span v-if="buffLeft(meal.id) > 0" class="text-xs text-green-700">Actif : {{ Math.ceil(buffLeft(meal.id)) }} s</span>
                <span class="text-xs text-gray-600">
                    {{ eaten(meal.id) % meal.milestoneEvery }} / {{ meal.milestoneEvery }} avant {{ meal.milestoneDescription }}
                    <template v-if="milestonesReached(miner.diet, meal)"> (déjà ×{{ milestonesReached(miner.diet, meal) }})</template>
                </span>
            </button>
        </div>
        <div class="rounded-sm border border-gray-300 bg-white p-2 text-xs flex flex-col gap-1">
            <div v-for="block in minedBlocks" :key="block.id" class="flex items-center gap-2">
                <span class="inline-block w-3 h-3 rounded-xs" :style="{ background: block.color }" />
                {{ block.name }} : {{ block.energy }} énergie
            </div>
        </div>
    </aside>
</template>
