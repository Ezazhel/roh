<script setup lang="ts">
import { onUnmounted, reactive } from 'vue';
import { usePeasantStore } from '@/stores/peasant';
import { WATER_STROKE_PX } from '@/core/data/watering';
import ProgressBar from './ProgressBar.vue';
import { useFormat } from '@/composables/useFormat';

defineProps<{ passive?: boolean }>();

const peasant = usePeasantStore();
const format = useFormat();

/** 0 to 1: how full of water the cell's soil is. */
const wetness = (index: number) => (peasant.farm.soil[index]?.water ?? 0) / peasant.wateringStats.soilWaterMax;
const isWet = (index: number) => peasant.farm.soil[index]?.state === 'wet';

/** Pointer distance moved over the hovered cell since its last stroke. Input only, never saved. */
let strokeDistance = 0;

function resetStroke() {
    strokeDistance = 0;
}

/** Watering follows the hand: every WATER_STROKE_PX moved over a cell pours one stroke. */
function onCellPointerMove(index: number, event: PointerEvent) {
    strokeDistance += Math.hypot(event.movementX, event.movementY);
    while (strokeDistance >= WATER_STROKE_PX) {
        strokeDistance -= WATER_STROKE_PX;
        peasant.water(index);
    }
}

/** How long a cell stays golden after a golden seed, in milliseconds. */
const GOLDEN_FLASH = 1500;

/**
 * Cells showing a golden seed, with the seeds it gave. Display only: it is not game state,
 * so it is neither saved nor seen by the core.
 */
const goldenCells = reactive(new Map<number, number>());
const timers = new Map<number, ReturnType<typeof setTimeout>>();

function clearGolden(index: number) {
    clearTimeout(timers.get(index));
    timers.delete(index);
    goldenCells.delete(index);
}

function onCellClick(index: number) {
    // Clicking again (to replant) ends the flash at once.
    clearGolden(index);
    const result = peasant.useCell(index);
    if (!result?.golden) return;
    goldenCells.set(index, result.seeds);
    timers.set(index, setTimeout(() => clearGolden(index), GOLDEN_FLASH));
}

onUnmounted(() => timers.forEach((timer) => clearTimeout(timer)));
</script>

<template>
    <div class="w-full space-y-2">
        <section class="grid gap-2 place-content-center" role="grid" aria-label="Champ"
            :style="{ gridTemplateColumns: `repeat(${peasant.farm.size}, 128px)`, gridTemplateRows: `repeat(${peasant.farm.size}, 128px)` }">
            <button v-for="(cell, cellIndex) in peasant.farm.grid" :key="cellIndex"
                class="relative overflow-hidden border border-gray-900 flex flex-col gap-2 items-center justify-center rounded-sm p-2 bg-white transition-colors duration-500 disabled:bg-gray-100 disabled:cursor-default data-[wet=true]:border-sky-600 data-[golden=true]:bg-yellow-300 data-[golden=true]:border-yellow-600 data-[golden=true]:shadow-[0_0_16px_rgba(234,179,8,0.8)]"
                :data-golden="goldenCells.has(cellIndex)"
                :data-wet="isWet(cellIndex)"
                :disabled="passive"
                @pointermove="onCellPointerMove(cellIndex, $event)"
                @pointerleave="resetStroke"
                @click="onCellClick(cellIndex)">
                <!-- Water in the soil: fills from the bottom, solid blue once wet, drains as it dries. -->
                <span v-if="!goldenCells.has(cellIndex)" aria-hidden="true"
                    class="absolute inset-x-0 bottom-0 bg-sky-100 data-[wet=true]:bg-sky-300"
                    :data-wet="isWet(cellIndex)"
                    :style="{ height: `${wetness(cellIndex) * 100}%` }" />
                <template v-if="goldenCells.has(cellIndex)">
                    <span class="text-sm font-bold text-yellow-900" role="status">Graine dorée !</span>
                    <span class="text-xs font-bold text-yellow-900">+{{ format(goldenCells.get(cellIndex)!) }} graines</span>
                </template>
                <template v-else>
                    <span class="relative text-2xl font-bold">{{ cell?.seedId }}</span>
                    <span v-if="isWet(cellIndex)" class="sr-only">Terre mouillée</span>
                    <ProgressBar v-if="cell && !cell.grown" class="relative" :progress="cell.progress" />
                    <span v-else-if="cell?.grown"
                        class="relative px-4 py-1 rounded-sm text-xs font-bold text-orange-500 bg-amber-300 border border-amber-500">Récolter</span>
                </template>
            </button>
        </section>
    </div>
</template>
