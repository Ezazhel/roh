<script setup lang="ts">
import { computed } from 'vue';
import { usePeasantStore } from '@/stores/peasant';
import { useFormat } from '@/composables/useFormat';
import { vRepeat } from '@/directives/repeat';

const peasant = usePeasantStore();
const format = useFormat();

const water = computed(() => peasant.farm.wateringCan.water);
const max = computed(() => peasant.wateringStats.waterCanMax);
const isFull = computed(() => water.value >= max.value);
</script>

<template>
    <section class="flex flex-col gap-1 w-64 mx-auto text-sm" aria-labelledby="watering-can-title">
        <h2 id="watering-can-title" class="font-bold">💧 Arrosoir</h2>
        <!--
            The gauge is the button. Click: instant refill. Hold: keeps refilling, a bit slower than clicking.
            Full, it stays readable (aria-disabled, not disabled) and a refill does nothing.
        -->
        <button v-repeat="{ action: peasant.refillCan }" type="button"
            class="relative h-9 overflow-hidden rounded-sm border border-sky-600 bg-sky-50 font-bold select-none touch-manipulation cursor-pointer aria-disabled:cursor-default hover:not-aria-disabled:border-sky-800 active:not-aria-disabled:scale-[0.98] transition-transform"
            :aria-disabled="isFull"
            :aria-label="`Remplir l'arrosoir : ${format(water)} sur ${format(max)}, +${format(peasant.wateringStats.waterCanRefill)} par clic`"
            @click="peasant.refillCan()">
            <span aria-hidden="true" class="absolute inset-y-0 left-0 bg-sky-300 transition-[width] duration-150"
                :style="{ width: `${(water / max) * 100}%` }" />
            <span aria-hidden="true" class="relative flex justify-between items-center px-3">
                <span>{{ isFull ? 'Plein' : `Remplir (+${format(peasant.wateringStats.waterCanRefill)})` }}</span>
                <span class="tabular-nums font-normal">{{ format(water) }} / {{ format(max) }}</span>
            </span>
        </button>
        <p class="text-xs text-gray-600">Survole une case pour l'arroser. Maintiens la jauge pour remplir en continu.</p>
    </section>
</template>
