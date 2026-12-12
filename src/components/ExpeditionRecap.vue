<script setup lang="ts">
import { computed } from 'vue';
import { BLOCKS, MINED_BLOCKS, type MinedResource } from '@/core/data/blocks';
import { resourceName } from '@/core/data/resources';
import type { ExpeditionRecap } from '@/core/miner/mine';
import { useFormat } from '@/composables/useFormat';

const props = defineProps<{ recap: ExpeditionRecap }>();
defineEmits<{ close: [] }>();
const format = useFormat();

const broken = computed(() => MINED_BLOCKS.filter((block) => props.recap.broken[block.id]).map((block) => ({ block, count: props.recap.broken[block.id]! })));
const loot = computed(() => (Object.entries(props.recap.loot) as [MinedResource, number][]).filter(([, amount]) => amount > 0));
const total = computed(() => broken.value.reduce((sum, { count }) => sum + count, 0));
</script>

<template>
    <section class="flex flex-col gap-3 p-4 rounded-sm border border-gray-900 bg-white text-sm" aria-labelledby="recap-title">
        <h2 id="recap-title" class="text-lg font-bold">Bilan de l'expédition</h2>
        <div class="flex justify-between items-baseline">
            <span><b>Profondeur atteinte</b> {{ recap.deepest }}</span>
            <span v-if="recap.newRecord" class="px-2 rounded-full text-xs font-bold text-white bg-amber-600">Nouveau record !</span>
        </div>
        <div class="flex flex-col gap-1">
            <b>Blocs cassés : {{ total }}</b>
            <span v-if="!total" class="text-xs text-gray-600">Aucun.</span>
            <span v-for="{ block, count } in broken" :key="block.id" class="flex items-center gap-2 text-xs">
                <span class="inline-block w-3 h-3 rounded-xs border border-black/25" :style="{ background: BLOCKS[block.id].color }" />
                {{ block.name }} × {{ count }}
            </span>
        </div>
        <div class="flex flex-col gap-1">
            <b>Rapporté</b>
            <span class="text-xs">{{ format(recap.soil) }} terre</span>
            <span v-for="[resource, amount] in loot" :key="resource" class="text-xs">{{ format(amount) }} {{ resourceName(resource, amount) }}</span>
        </div>
        <button type="button" class="px-3 py-2 rounded-sm font-bold bg-amber-300 border border-amber-500" @click="$emit('close')">
            Continuer
        </button>
        <p class="text-xs text-gray-500">Ce bilan peut être masqué dans les paramètres.</p>
    </section>
</template>
