<script setup lang="ts">
import { BLOCKS } from '@/core/data/blocks';
import { BUFF_DURATION, freeSlot, getMeal, MEALS, milestonesReached } from '@/core/miner/food';
import { isAtSurface } from '@/core/miner/mine';
import { useResourcesStore } from '@/stores/resources';
import { useMinerStore } from '@/stores/miner';
import ProgressBar from './ProgressBar.vue';
import SettingsPanel from './SettingsPanel.vue';
import SidebarMenu from './SidebarMenu.vue';
import type { SidebarTab } from './sidebarMenu';
import { useFormat } from '@/composables/useFormat';
import { SEEDS } from '@/core/data/seeds';
import { gameBus } from '@/core/bus';
import { usePeasantStore } from '@/stores/peasant';
import { onUnmounted, ref } from 'vue';

const TABS: SidebarTab<'mine' | 'settings'>[] = [
    { id: 'mine', label: 'Mine', icon: '⛏️' },
    { id: 'settings', label: 'Paramètres', icon: '⚙️' },
];

const miner = useMinerStore();
const resources = useResourcesStore();
const format = useFormat();
/** @returns m:ss */
const clock = (seconds: number) => {
    const total = Math.ceil(seconds);
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};
const eaten = (mealId: string) => miner.diet.eaten[mealId] ?? 0;
const minedBlocks = [BLOCKS.dirt, BLOCKS.rock, BLOCKS.hardRock];

const peasant = usePeasantStore();
/** Seeds the miner can find, found or not. */
const findableSeeds = SEEDS.filter((seed) => seed.discovery);
/** The last discovery, shown for a few seconds. */
const discovery = ref<string | null>(null);
let discoveryTimer: ReturnType<typeof setTimeout> | undefined;
const stopListening = gameBus.on('seedDiscovered', ({ seedId }) => {
    discovery.value = seedId;
    clearTimeout(discoveryTimer);
    discoveryTimer = setTimeout(() => (discovery.value = null), 6000);
});
onUnmounted(() => {
    stopListening();
    clearTimeout(discoveryTimer);
});
</script>

<template>
    <SidebarMenu :tabs="TABS">
      <template #mine>
      <div class="flex flex-col gap-2 text-sm">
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
        <p role="status" class="empty:hidden rounded-sm border border-green-600 bg-green-50 p-2 font-bold"><template v-if="discovery">🌱 Graine {{ discovery }} découverte ! Le prochain paysan pourra la planter.</template></p>
        <div class="rounded-sm border border-gray-900 bg-white p-2">
            <div><b>Profondeur</b> {{ miner.mine.player.y + 1 }}</div>
            <div class="text-xs text-gray-600">Record de l'expédition : {{ miner.mine.deepest }}</div>
        </div>
        <button class="px-3 py-2 rounded-sm font-bold bg-sky-200 border border-sky-500 disabled:opacity-50"
            :disabled="isAtSurface(miner.mine)" @click="miner.exitMine()">
            Sortir de la mine
            <span class="block text-xs font-normal">La mine change à chaque expédition</span>
        </button>
        <div class="rounded-sm border border-gray-900 bg-white p-2 flex flex-col gap-1">
            <b>Graines à trouver</b>
            <span v-for="seed in findableSeeds" :key="seed.id" class="text-xs">
                <template v-if="peasant.farm.unlocked.includes(seed.id)">✓ Graine {{ seed.name }} trouvée</template>
                <template v-else>○ Graine {{ seed.name }} : creuse la terre, profondeur {{ seed.discovery!.minDepth }} ou plus</template>
            </span>
        </div>
        <div class="flex flex-col gap-2">
            <b>Estomac</b>
            <div v-for="(slot, index) in miner.diet.stomach" :key="index"
                class="rounded-sm border border-gray-900 bg-white p-2 text-xs flex flex-col gap-1">
                <template v-if="slot.mealId">
                    <b>{{ getMeal(slot.mealId)?.name }}</b>
                    <span v-if="slot.buffRemaining > 0" class="text-green-700">
                        {{ getMeal(slot.mealId)?.buffDescription }} : {{ clock(slot.buffRemaining) }}
                    </span>
                    <span class="text-gray-600">Digestion : {{ clock(slot.digestionRemaining) }} avant le prochain repas</span>
                </template>
                <span v-else class="text-gray-600">Vide : prêt à manger</span>
            </div>
            <button v-for="meal in MEALS" :key="meal.id"
                class="flex flex-col gap-1 text-left px-3 py-2 rounded-sm border border-gray-900 bg-white disabled:opacity-50"
                :disabled="!freeSlot(miner.diet) || resources.seeds < meal.cost" @click="miner.eat(meal.id)">
                <span class="flex justify-between">
                    <b>{{ meal.name }}</b>
                    <span class="text-xs">{{ format(meal.cost) }} graines</span>
                </span>
                <span class="text-xs">{{ meal.buffDescription }} pendant {{ clock(BUFF_DURATION) }}</span>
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
      </div>
      </template>
      <template #settings>
        <SettingsPanel />
      </template>
    </SidebarMenu>
</template>
