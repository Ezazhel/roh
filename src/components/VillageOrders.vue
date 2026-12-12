<script setup lang="ts">
import { getSeed } from '@/core/data/seeds';
import { isComplete } from '@/core/peasant/orders';
import { usePeasantStore } from '@/stores/peasant';
import { useFormat } from '@/composables/useFormat';
import ProgressBar from './ProgressBar.vue';

const peasant = usePeasantStore();
const format = useFormat();
</script>

<template>
    <section class="flex flex-col gap-2 text-sm" aria-labelledby="orders-title">
        <h2 id="orders-title" class="font-bold">Commandes du village</h2>
        <p class="text-xs text-gray-600">Récolte ce que le village demande pour une récompense.</p>
        <article v-for="order in peasant.farm.orders" :key="order.id"
            class="flex flex-col gap-1 rounded-sm border border-gray-900 bg-white p-2 data-[done=true]:border-green-600 data-[done=true]:bg-green-50"
            :data-done="isComplete(order)">
            <span class="flex justify-between items-baseline">
                <b>Récolter {{ order.amount }} × {{ getSeed(order.seedId)?.name ?? order.seedId }}</b>
                <span class="text-xs tabular-nums">{{ Math.min(order.progress, order.amount) }} / {{ order.amount }}</span>
            </span>
            <ProgressBar :progress="Math.min(order.progress / order.amount, 1)" />
            <span class="text-xs text-gray-700">Récompense : {{ format(order.reward.seeds) }} graines</span>
            <div class="flex gap-2 mt-1">
                <button type="button" class="flex-1 px-3 py-1 rounded-sm font-bold bg-amber-300 border border-amber-500 disabled:opacity-50"
                    :disabled="!isComplete(order)" @click="peasant.claimOrder(order.id)">
                    Livrer
                </button>
                <button type="button" class="px-3 py-1 rounded-sm border border-gray-900 bg-white disabled:opacity-50"
                    :disabled="peasant.farm.orderRerollIn > 0" @click="peasant.rerollOrder(order.id)">
                    Changer<template v-if="peasant.farm.orderRerollIn > 0"> ({{ Math.ceil(peasant.farm.orderRerollIn) }} s)</template>
                </button>
            </div>
        </article>
    </section>
</template>
