<script setup lang="ts">
import { BLOCKS } from '@/core/data/blocks';
import { getSeed } from '@/core/data/seeds';
import { resourceName } from '@/core/data/resources';
import { isComplete, type Order, type OrderBoard } from '@/core/orders';
import { useFormat } from '@/composables/useFormat';
import ProgressBar from './ProgressBar.vue';

defineProps<{
    board: OrderBoard;
    title: string;
    hint: string;
}>();
const emit = defineEmits<{ claim: [id: number], reroll: [id: number] }>();
const format = useFormat();

function describe(order: Order): string {
    const { target } = order;
    if (target.kind === 'harvest') return `Récolter ${order.amount} × Graine ${getSeed(target.seedId)?.name ?? target.seedId}`;
    if (target.kind === 'mine') return `Casser ${order.amount} × ${BLOCKS[target.block].name}`;
    return `Atteindre la profondeur ${order.amount}`;
}
</script>

<template>
    <section class="flex flex-col gap-2 text-sm" aria-labelledby="orders-title">
        <h2 id="orders-title" class="font-bold">{{ title }}</h2>
        <p class="text-xs text-gray-600">{{ hint }}</p>
        <article v-for="order in board.orders" :key="order.id"
            class="flex flex-col gap-1 rounded-sm border border-gray-900 bg-white p-2 data-[done=true]:border-green-600 data-[done=true]:bg-green-50 data-[rare=true]:border-amber-500"
            :data-done="isComplete(order)" :data-rare="order.reward.resource === 'copper'">
            <span class="flex justify-between items-baseline">
                <b>{{ describe(order) }}</b>
                <span class="text-xs tabular-nums">{{ Math.min(order.progress, order.amount) }} / {{ order.amount }}</span>
            </span>
            <ProgressBar :progress="Math.min(order.progress / order.amount, 1)" />
            <span class="text-xs text-gray-700">
                Récompense : {{ format(order.reward.amount) }} {{ resourceName(order.reward.resource, order.reward.amount) }}
                <span v-if="order.reward.resource === 'copper'" class="ml-1 px-1.5 rounded-full text-[10px] font-bold text-white bg-amber-600">Rare</span>
            </span>
            <div class="flex gap-2 mt-1">
                <button type="button" class="flex-1 px-3 py-1 rounded-sm font-bold bg-amber-300 border border-amber-500 disabled:opacity-50"
                    :disabled="!isComplete(order)" @click="emit('claim', order.id)">
                    Livrer
                </button>
                <button type="button" class="px-3 py-1 rounded-sm border border-gray-900 bg-white disabled:opacity-50"
                    :disabled="board.orderRerollIn > 0" @click="emit('reroll', order.id)">
                    Changer<template v-if="board.orderRerollIn > 0"> ({{ Math.ceil(board.orderRerollIn) }} s)</template>
                </button>
            </div>
        </article>
    </section>
</template>
