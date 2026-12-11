<script setup lang="ts">
import { UPGRADES } from '@/core/data/upgrades';
import { isMaxed, isRevealed, nextCost, upgradeLevel } from '@/core/peasant/upgrades';
import { computed } from 'vue';
import { usePeasantStore } from '@/stores/peasant';
import { useResourcesStore } from '@/stores/resources';
import { useFormat } from '@/composables/useFormat';

const peasant = usePeasantStore();
const resources = useResourcesStore();
const format = useFormat();

const level = (id: string) => upgradeLevel(peasant.farm.upgrades, id);
const cost = (id: string) => nextCost(peasant.farm.upgrades, id);
const shown = computed(() => UPGRADES.filter((upgrade) => isRevealed(upgrade, peasant.farm.revealedUpgrades)));
</script>

<template>
    <div v-for="upgrade in shown" :key="upgrade.id"
        class="flex flex-col gap-1 px-3 py-2 rounded-sm border border-gray-900 bg-white text-sm">
        <span class="flex justify-between items-center">
            <b>
                {{ upgrade.name }}
                <span v-if="upgrade.requires && !level(upgrade.id)" class="ml-1 px-1.5 rounded-full text-[10px] font-bold text-white bg-green-600">Nouveau</span>
            </b>
            <span class="text-xs text-gray-500 bg-gray-200 rounded-full px-2 py-1">
                Niv. {{ level(upgrade.id) }}<template v-if="upgrade.maxLevel"> / {{ upgrade.maxLevel }}</template>
            </span>
        </span>
        <span class="text-xs text-gray-700">{{ level(upgrade.id) ? upgrade.effect(level(upgrade.id)) : 'Aucun effet' }}</span>
        <template v-if="!isMaxed(upgrade, level(upgrade.id))">
            <span class="text-xs text-gray-500">Niveau suivant : {{ upgrade.effect(level(upgrade.id) + 1) }}</span>
            <button class="mt-1 px-3 py-1 rounded-sm font-bold bg-amber-300 border border-amber-500 disabled:opacity-50"
                :disabled="resources.seeds < (cost(upgrade.id) ?? Infinity)"
                @click="peasant.buyUpgrade(upgrade.id)">
                Améliorer : {{ format(cost(upgrade.id) ?? 0) }} graines
            </button>
        </template>
        <span v-else class="text-xs font-bold text-green-700">Niveau maximum</span>
    </div>
</template>
