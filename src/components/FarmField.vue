<script setup lang="ts">
import { onUnmounted, reactive, ref } from 'vue';
import { usePeasantStore } from '@/stores/peasant';
import { WATER_STROKE_PX } from '@/core/data/watering';
import { RIPENING_WARNING } from '@/core/data/timing';
import { cellGrowthTime, neighbours, type Cell, type HarvestResult } from '@/core/peasant/farm';
import { crowOn } from '@/core/peasant/events';
import { FARM_EVENTS } from '@/core/data/events';
import { getSeed } from '@/core/data/seeds';
import ProgressBar from './ProgressBar.vue';
import FloatingText from './FloatingText.vue';
import { useFormat } from '@/composables/useFormat';

defineProps<{ passive?: boolean }>();

const peasant = usePeasantStore();
const format = useFormat();

/** 0 to 1: how full of water the cell's soil is. */
const wetness = (index: number) => (peasant.farm.soil[index]?.water ?? 0) / peasant.wateringStats.soilWaterMax;
const isWet = (index: number) => peasant.farm.soil[index]?.state === 'wet';

/** A growing crop is faded, more solid as it grows; a grown one is fully opaque. */
const cropOpacity = (cell: Cell) => (cell.grown ? 1 : 0.4 + 0.3 * cell.progress);
/** What the planted neighbours give this cell, one line per neighbour seed. */
function neighbourBonuses(index: number): string[] {
    return neighbours(peasant.farm, index).flatMap((other) => {
        const cell = peasant.farm.grid[other];
        const bonus = cell && getSeed(cell.seedId)?.neighbourBonus;
        return bonus ? [`${bonus.description} (voisin ${cell.seedId})`] : [];
    });
}

/** The last second before ripening: the bar warns that the perfect moment is close. */
const isRipening = (cell: Cell, index: number) =>
    !cell.grown && (1 - cell.progress) * cellGrowthTime(peasant.farm, index) <= RIPENING_WARNING;

function cellLabel(cell: Cell | null, index: number): string {
    const bonuses = neighbourBonuses(index);
    const soil = (isWet(index) ? ', terre mouillée' : '') + (bonuses.length ? `, ${bonuses.join(', ')}` : '');
    if (crowOn(peasant.farm, index)) return `Un corbeau sur ${cell?.seedId ?? 'la case'} : clique pour le chasser`;
    if (!cell) return `Case vide${soil}`;
    if (cell.grown) return `${cell.seedId}, prête : clique pour récolter${soil}`;
    return `${cell.seedId}, pousse ${Math.floor(cell.progress * 100)} %${soil}`;
}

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

/** Display only: neither saved nor seen by the core. */
const goldenCells = reactive(new Set<number>());
const goldenTimers = new Map<number, ReturnType<typeof setTimeout>>();

interface Feedback {
    id: number;
    text: string;
    variant: 'perfect' | 'good' | 'golden' | 'gain';
    top: number;
}

/** Floating texts per cell; several can overlap ("Perfect !" over "+3"). */
const feedback = reactive(new Map<number, Feedback[]>());
const nextId = ref(0);
/** Read by screen readers: the floating texts are decorative. */
const announcement = ref('');

function addFeedback(index: number, text: string, variant: Feedback['variant'], top: number) {
    const list = feedback.get(index) ?? [];
    list.push({ id: nextId.value++, text, variant, top });
    feedback.set(index, list);
}

function removeFeedback(index: number, id: number) {
    const list = (feedback.get(index) ?? []).filter((item) => item.id !== id);
    if (list.length) feedback.set(index, list);
    else feedback.delete(index);
}

function showHarvest(index: number, result: HarvestResult) {
    if (result.timing === 'perfect') addFeedback(index, 'Perfect !', 'perfect', 15);
    else if (result.timing === 'good') addFeedback(index, 'Good', 'good', 15);
    addFeedback(index, `+${format(result.seeds)}`, result.golden ? 'golden' : 'gain', 45);
    const timing = result.timing === 'perfect' ? 'Perfect ! ' : result.timing === 'good' ? 'Good. ' : '';
    announcement.value = `${timing}${result.golden ? 'Graine dorée ! ' : ''}+${format(result.seeds)} graines`;
    if (!result.golden) return;
    clearTimeout(goldenTimers.get(index));
    goldenCells.add(index);
    goldenTimers.set(index, setTimeout(() => goldenCells.delete(index), GOLDEN_FLASH));
}

function onCellClick(index: number) {
    const chased = peasant.chaseCrow(index);
    if (chased) {
        addFeedback(index, 'Ouste !', 'good', 15);
        addFeedback(index, `+${format(chased)}`, 'gain', 45);
        announcement.value = `Corbeau chassé, +${format(chased)} graine`;
        return;
    }
    const result = peasant.useCell(index);
    if (result) showHarvest(index, result);
}

onUnmounted(() => goldenTimers.forEach((timer) => clearTimeout(timer)));
</script>

<template>
    <div class="w-full space-y-2">
        <section class="grid gap-2 place-content-center" role="grid" aria-label="Champ"
            :style="{ gridTemplateColumns: `repeat(${peasant.farm.size}, 128px)`, gridTemplateRows: `repeat(${peasant.farm.size}, 128px)` }">
            <button v-for="(cell, cellIndex) in peasant.farm.grid" :key="cellIndex"
                class="relative border border-gray-900 flex flex-col gap-2 items-center justify-center rounded-sm p-2 bg-white transition-colors duration-500 disabled:bg-gray-100 disabled:cursor-default data-[grown=true]:border-2 data-[wet=true]:border-sky-600 data-[golden=true]:bg-yellow-300 data-[golden=true]:border-yellow-600 data-[golden=true]:shadow-[0_0_16px_rgba(234,179,8,0.8)]"
                :data-golden="goldenCells.has(cellIndex)"
                :data-wet="isWet(cellIndex)"
                :data-grown="cell?.grown ?? false"
                :aria-label="cellLabel(cell, cellIndex)"
                :disabled="passive"
                @pointermove="onCellPointerMove(cellIndex, $event)"
                @pointerleave="resetStroke"
                @click="onCellClick(cellIndex)">
                <!-- Water in the soil: fills from the bottom, solid blue once wet, drains as it dries. -->
                <span v-if="!goldenCells.has(cellIndex)" aria-hidden="true" class="absolute inset-0 overflow-hidden rounded-sm">
                    <span class="absolute inset-x-0 bottom-0 bg-sky-100 data-[wet=true]:bg-sky-300"
                        :data-wet="isWet(cellIndex)"
                        :style="{ height: `${wetness(cellIndex) * 100}%` }" />
                </span>
                <span v-if="neighbourBonuses(cellIndex).length" class="group absolute top-1 right-1 text-sm leading-none cursor-help">
                    <span aria-hidden="true">✨</span>
                    <span role="tooltip"
                        class="hidden group-hover:flex flex-col gap-0.5 absolute right-0 top-full mt-1 z-20 w-48 p-2 rounded-sm bg-gray-900 text-white text-xs font-normal text-left shadow-lg">
                        <b>Bonus des voisins</b>
                        <span v-for="line in neighbourBonuses(cellIndex)" :key="line">{{ line }}</span>
                    </span>
                </span>
                <template v-if="cell">
                    <span class="relative text-2xl font-bold transition-opacity" :style="{ opacity: cropOpacity(cell) }">{{ cell.seedId }}</span>
                    <ProgressBar v-if="!cell.grown" class="relative" :class="{ 'ripening': isRipening(cell, cellIndex) }" :progress="cell.progress" />
                </template>
                <span v-if="crowOn(peasant.farm, cellIndex)" aria-hidden="true"
                    class="crow absolute inset-0 z-10 flex flex-col items-center justify-center bg-gray-900/20 rounded-sm">
                    <span class="text-5xl">{{ FARM_EVENTS.crow.icon }}</span>
                    <span class="text-xs font-bold text-gray-900 bg-white/80 rounded-sm px-1">mange dans {{ Math.ceil(peasant.farm.event!.remaining) }} s</span>
                </span>
                <FloatingText v-for="item in feedback.get(cellIndex) ?? []" :key="item.id"
                    :text="item.text" :variant="item.variant" :top="item.top"
                    @done="removeFeedback(cellIndex, item.id)" />
            </button>
        </section>
        <p class="sr-only" role="status">{{ announcement }}</p>
    </div>
</template>

<style scoped>
/* The last second before ripening: amber and pulsing, so the perfect moment can be anticipated. */
.ripening :deep(div) {
    background-color: var(--color-amber-400);
}

.ripening {
    animation: ripening-pulse 400ms ease-in-out infinite alternate;
}

/* The crow hops on its cell. */
.crow > span:first-child {
    animation: crow-hop 600ms ease-in-out infinite alternate;
}

@keyframes crow-hop {
    from { transform: translateY(0) rotate(-6deg); }
    to { transform: translateY(-6px) rotate(6deg); }
}

@media (prefers-reduced-motion: reduce) {
    .crow > span:first-child,
    .ripening {
        animation: none;
    }
}

@keyframes ripening-pulse {
    from { box-shadow: 0 0 0 0 rgba(245, 158, 11, 0); }
    to { box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.6); }
}
</style>
