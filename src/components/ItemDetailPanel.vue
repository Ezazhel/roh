<script setup lang="ts">
import { QUALITY_COLORS } from '@/core/data/quality';
import { useItemDetailStore } from '@/stores/itemDetail';

const detail = useItemDetailStore();
</script>

<template>
    <!-- Template from Rise of Heroes: dark panel, white border, name in the quality colour. -->
    <Transition name="detail">
        <div v-if="detail.shown" role="tooltip" id="item-detail"
            class="fixed bottom-4 left-4 z-50 w-64 flex flex-col gap-1 p-2 rounded-[5px] border-2 border-white text-white text-sm shadow-lg pointer-events-none"
            style="background: hsl(228, 60%, 8%)">
            <b class="text-base" :style="{ color: QUALITY_COLORS[detail.shown.quality] }">{{ detail.shown.name }}</b>
            <span class="text-xs text-gray-300">{{ detail.shown.kind }}</span>
            <div v-for="([left, right], index) in detail.shown.stats" :key="index" class="flex justify-between text-xs">
                <span>{{ left }}</span><span>{{ right }}</span>
            </div>
            <span v-for="line in detail.shown.lines ?? []" :key="line" class="text-xs" style="color: hsla(145, 63%, 40%, 1)">{{ line }}</span>
            <i v-if="detail.shown.description" class="text-xs text-amber-200">« {{ detail.shown.description }} »</i>
        </div>
    </Transition>
</template>

<style scoped>
.detail-enter-active,
.detail-leave-active {
    transition: opacity 120ms ease;
}
.detail-enter-from,
.detail-leave-to {
    opacity: 0;
}
</style>
