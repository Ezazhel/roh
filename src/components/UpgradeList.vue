<script setup lang="ts">
import { computed } from 'vue';
import type { UpgradeDef } from '@/core/data/upgrades';
import { resourceName } from '@/core/data/resources';
import { isMaxed, isRevealed, nextCost, upgradeCurrency, upgradeLevel, type UpgradeLevels } from '@/core/upgrades';
import { useResourcesStore } from '@/stores/resources';
import { useFormat } from '@/composables/useFormat';

const props = defineProps<{
    upgrades: readonly UpgradeDef[];
    levels: UpgradeLevels;
    revealed: readonly string[];
}>();
const emit = defineEmits<{ buy: [id: string] }>();

const resources = useResourcesStore();
const format = useFormat();

const level = (id: string) => upgradeLevel(props.levels, id);
const cost = (id: string) => nextCost(props.levels, id);
const currency = (upgrade: UpgradeDef) => upgradeCurrency(upgrade, level(upgrade.id));
const shown = computed(() => props.upgrades.filter((upgrade) => isRevealed(upgrade, props.revealed)));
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
                :disabled="resources[currency(upgrade)] < (cost(upgrade.id) ?? Infinity)"
                @click="emit('buy', upgrade.id)">
                Améliorer : {{ format(cost(upgrade.id) ?? 0) }} {{ resourceName(currency(upgrade), cost(upgrade.id) ?? 0) }}
            </button>
        </template>
        <span v-else class="text-xs font-bold text-green-700">Niveau maximum</span>
    </div>
</template>
