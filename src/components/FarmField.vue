<script setup lang="ts">
import { usePeasantStore } from '@/stores/peasant';
import ProgressBar from './ProgressBar.vue';

defineProps<{ passive?: boolean }>();

const peasant = usePeasantStore();
</script>

<template>
    <div class="w-full space-y-2 py-4">
        <section class="grid gap-2 place-content-center" role="grid" aria-label="Champ"
            :style="{ gridTemplateColumns: `repeat(${peasant.farm.size}, 128px)`, gridTemplateRows: `repeat(${peasant.farm.size}, 128px)` }">
            <button v-for="(cell, cellIndex) in peasant.farm.grid" :key="cellIndex"
                class="border border-gray-900 flex flex-col gap-2 items-center justify-center rounded-sm p-2 bg-white disabled:bg-gray-100 disabled:cursor-default"
                :disabled="passive"
                @click="peasant.useCell(cellIndex)">
                <span class="text-2xl font-bold">{{ cell?.seedId }}</span>
                <ProgressBar v-if="cell && !cell.grown" :progress="cell.progress" />
                <span v-else-if="cell?.grown"
                    class="px-4 py-1 rounded-sm text-xs font-bold text-orange-500 bg-amber-300 border border-amber-500">Récolter</span>
            </button>
        </section>
    </div>
</template>
