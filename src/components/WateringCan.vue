<script setup lang="ts">
import { usePeasantStore } from '@/stores/peasant';
import { useFormat } from '@/composables/useFormat';
import ProgressBar from './ProgressBar.vue';
import { vRepeat } from '@/directives/repeat';

const peasant = usePeasantStore();
const format = useFormat();
</script>

<template>
    <section class="flex flex-col gap-1 w-64 mx-auto text-sm" aria-labelledby="watering-can-title">
        <div class="flex justify-between items-baseline">
            <h2 id="watering-can-title" class="font-bold">💧 Arrosoir</h2>
            <span class="tabular-nums">{{ format(peasant.farm.wateringCan.water) }} / {{ format(peasant.wateringStats.waterCanMax) }}</span>
        </div>
        <ProgressBar :progress="peasant.farm.wateringCan.water / peasant.wateringStats.waterCanMax" />
        <!-- Click: instant refill. Hover or hold: keeps refilling, a bit slower than clicking. -->
        <button v-repeat="{ action: peasant.refillCan, hover: true }" type="button"
            class="mt-1 px-3 py-1 rounded-sm font-bold bg-sky-200 border border-sky-500 select-none touch-manipulation disabled:opacity-50"
            :disabled="peasant.farm.wateringCan.water >= peasant.wateringStats.waterCanMax"
            @click="peasant.refillCan()">
            Remplir (+{{ format(peasant.wateringStats.waterCanRefill) }})
        </button>
        <p class="text-xs text-gray-600">Survole une case pour l'arroser. Survole ou maintiens Remplir pour remplir en continu.</p>
    </section>
</template>
