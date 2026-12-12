<script setup lang="ts">
import { MINED_BLOCKS } from '@/core/data/blocks';
import { resourceName } from '@/core/data/resources';
import { firstDepth, lapidexState, lootChances } from '@/core/miner/lapidex';
import ProgressBar from './ProgressBar.vue';
import { useMinerStore } from '@/stores/miner';
import { useFormat } from '@/composables/useFormat';
import { formatPercent } from '@/utils/format';

const miner = useMinerStore();
const format = useFormat();
const soilText = (range: readonly [number, number]) => (range[0] === range[1] ? `${range[0]}` : `${range[0]} à ${range[1]}`);
</script>

<template>
    <section class="flex flex-col gap-2 text-sm" aria-labelledby="lapidex-title">
        <h2 id="lapidex-title" class="font-bold">Lapidex</h2>
        <p class="text-xs text-gray-600">Casse un bloc assez de fois pour compléter sa fiche : ce qu'il peut rapporter, et à quelle profondeur.</p>
        <article v-for="block in MINED_BLOCKS" :key="block.id" class="flex flex-col gap-1 rounded-sm border border-gray-900 bg-white p-2">
            <template v-if="lapidexState(miner.lapidex, block.id) === 'studying'">
                <span class="flex items-center gap-2">
                    <span class="inline-block w-4 h-4 rounded-xs border border-black/25" :style="{ background: block.color }" aria-hidden="true" />
                    <b class="flex-1">{{ block.name }}</b>
                    <span class="text-xs tabular-nums text-gray-500">{{ miner.lapidex[block.id] }} / {{ block.lapidexBreaks }}</span>
                </span>
                <ProgressBar :progress="miner.lapidex[block.id]! / block.lapidexBreaks" />
                <span class="text-xs text-gray-500">Encore {{ block.lapidexBreaks - miner.lapidex[block.id]! }} à casser pour compléter la fiche.</span>
            </template>
            <template v-else-if="lapidexState(miner.lapidex, block.id) === 'complete'">
                <span class="flex items-center gap-2">
                    <span class="inline-block w-4 h-4 rounded-xs border border-black/25" :style="{ background: block.color }" aria-hidden="true" />
                    <b class="flex-1">{{ block.name }}</b>
                    <span class="text-xs text-gray-500">cassé {{ format(miner.lapidex[block.id]!) }} ×</span>
                </span>
                <span class="text-xs text-gray-700">{{ block.hp }} PV · dès la profondeur {{ firstDepth(block.id) ?? '?' }} · {{ soilText(block.soil) }} terre</span>
                <ul v-if="block.loot.length" class="text-xs" aria-label="Butins possibles">
                    <li v-for="(entry, index) in lootChances(block.loot)" :key="index" class="flex justify-between">
                        <span>{{ entry.drop ? `${entry.drop.amount} ${resourceName(entry.drop.resource, entry.drop.amount)}` : 'Rien de plus' }}</span>
                        <span class="tabular-nums text-gray-600">{{ formatPercent(entry.chance) }}</span>
                    </li>
                </ul>
            </template>
            <template v-else>
                <span class="flex items-center gap-2 text-gray-500">
                    <span class="inline-block w-4 h-4 rounded-xs bg-gray-800" aria-hidden="true" />
                    <b>???</b>
                </span>
                <span class="text-xs text-gray-500">Pas encore cassé.</span>
            </template>
        </article>
    </section>
</template>
