<script setup lang="ts">
import { BUFF_DURATION, freeSlot, getMeal, MEALS, milestonesReached } from '@/core/miner/food';
import { useResourcesStore } from '@/stores/resources';
import { useMinerStore } from '@/stores/miner';
import SettingsPanel from './SettingsPanel.vue';
import SidebarMenu from './SidebarMenu.vue';
import type { SidebarTab } from './sidebarMenu';
import { useFormat } from '@/composables/useFormat';
import { MINER_UPGRADES } from '@/core/data/upgrades';
import UpgradeList from './UpgradeList.vue';
import VillageOrders from './VillageOrders.vue';
import LapidexPanel from './LapidexPanel.vue';

/** Energy, depth and the legend sit under the mine; the sidebar is for the stomach. */
const TABS: SidebarTab<'mine' | 'quests' | 'upgrades' | 'lapidex' | 'settings'>[] = [
    { id: 'mine', label: 'Estomac', icon: '🍲' },
    { id: 'quests', label: 'Commandes', icon: '📜' },
    { id: 'upgrades', label: 'Améliorations', icon: '⬆️' },
    { id: 'lapidex', label: 'Lapidex', icon: '💎' },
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
</script>

<template>
    <SidebarMenu :tabs="TABS">
      <template #mine>
      <div class="flex flex-col gap-2 text-sm">
        <div class="flex flex-col gap-2">
            <h2 class="font-bold">Estomac</h2>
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
      </div>
      </template>
      <template #quests>
        <VillageOrders :board="miner.quests" title="Commandes du village" hint="Le village paie en graines ; une commande rare paie en cuivre."
            @claim="miner.claimQuest" @reroll="miner.rerollQuest" />
      </template>
      <template #upgrades>
        <UpgradeList :upgrades="MINER_UPGRADES" :levels="miner.upgrades" :revealed="miner.revealedUpgrades" @buy="miner.buyUpgrade" />
      </template>
      <template #lapidex>
        <LapidexPanel />
      </template>
      <template #settings>
        <SettingsPanel />
      </template>
    </SidebarMenu>
</template>
