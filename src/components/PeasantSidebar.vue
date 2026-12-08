<script setup lang="ts">
import { SEEDS } from '@/core/data/seeds';
import { GENERATION_THRESHOLD } from '@/core/generation';
import { masteryLevel, passiveSeedsPerSecond } from '@/core/peasant/farm';
import { growthTime, harvestYield, nextMilestone, reachedMilestones } from '@/core/peasant/mastery';
import { usePeasantStore } from '@/stores/peasant';
import { useResourcesStore } from '@/stores/resources';
import { useDynastyStore } from '@/stores/dynasty';
import ProgressBar from './ProgressBar.vue';

const peasant = usePeasantStore();
const resources = useResourcesStore();
const dynasty = useDynastyStore();

const level = (seedId: string) => masteryLevel(peasant.farm, seedId);
const exp = (seedId: string) => peasant.farm.mastery[seedId]?.exp ?? 0;
</script>

<template>
    <aside class="flex flex-col gap-2 p-4 bg-gray-100 min-h-full">
        <div class="rounded-sm border border-gray-900 bg-white p-2 text-sm">
            <template v-if="dynasty.activeJob === 'peasant'">
                <div>Production passive si tu passes la main :</div>
                <div class="font-bold">+{{ passiveSeedsPerSecond(peasant.farm).toFixed(3) }} graines/s</div>
                <button class="mt-2 w-full px-3 py-2 rounded-sm font-bold bg-amber-300 border border-amber-500 disabled:opacity-50"
                    :disabled="!dynasty.canAdvance" @click="dynasty.advanceGeneration()">
                    Passer la main
                    <span v-if="!dynasty.canAdvance" class="block text-xs font-normal">{{ GENERATION_THRESHOLD }} graines requises</span>
                </button>
            </template>
            <template v-else>
                <div>Ferme passive, maîtrise figée</div>
                <div class="font-bold">+{{ passiveSeedsPerSecond(peasant.farm).toFixed(3) }} graines/s</div>
            </template>
        </div>
        <template v-for="seed in SEEDS" :key="seed.id">
            <button v-if="peasant.farm.unlocked.includes(seed.id)"
                class="flex flex-col gap-1 text-left px-3 py-2 rounded-sm border border-gray-900 bg-white shadow hover:shadow-md transition-shadow data-[selected=true]:bg-gray-300"
                :data-selected="peasant.selectedSeedId === seed.id"
                @click="peasant.selectSeed(seed.id)">
                <span class="flex justify-between items-center">
                    <span class="font-bold">Graine {{ seed.name }}</span>
                    <span class="text-xs text-gray-500 bg-gray-200 rounded-full px-2 py-1">Niv. {{ level(seed.id) }}</span>
                </span>
                <span class="text-xs text-gray-600">
                    {{ harvestYield(seed, level(seed.id)).toFixed(2) }} graines en {{ growthTime(seed, level(seed.id)).toFixed(1) }} s
                </span>
                <ProgressBar :progress="exp(seed.id) / seed.expToNextLevel(level(seed.id))" />
                <span v-for="milestone in reachedMilestones(seed, level(seed.id))" :key="milestone.level" class="text-xs text-green-700">
                    ✓ Niv. {{ milestone.level }} : {{ milestone.description }}
                </span>
                <span v-if="nextMilestone(seed, level(seed.id))" class="text-xs text-gray-500">
                    Niv. {{ nextMilestone(seed, level(seed.id))!.level }} : {{ nextMilestone(seed, level(seed.id))!.description }}
                </span>
            </button>
            <button v-else
                class="px-3 py-2 rounded-sm border border-dashed border-gray-500 text-left disabled:opacity-50"
                :disabled="resources.seeds < seed.unlockCost"
                @click="peasant.unlockSeed(seed.id)">
                <span class="font-bold">Graine {{ seed.name }}</span>
                <span class="block text-xs">Débloquer : {{ seed.unlockCost }} graines</span>
            </button>
        </template>
    </aside>
</template>
