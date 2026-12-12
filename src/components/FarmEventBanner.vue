<script setup lang="ts">
import { computed } from 'vue';
import { FARM_EVENTS } from '@/core/data/events';
import { usePeasantStore } from '@/stores/peasant';

const peasant = usePeasantStore();
const event = computed(() => peasant.farm.event);
const def = computed(() => (event.value ? FARM_EVENTS[event.value.id] : null));
</script>

<template>
    <p class="max-w-xs mx-auto min-h-13 text-sm text-center" role="status">
        <span v-if="event && def" class="inline-flex flex-wrap justify-center items-center gap-x-2 px-3 py-1 rounded-2xl border border-gray-900 bg-white shadow-sm">
            <span aria-hidden="true">{{ def.icon }}</span>
            <b>{{ def.name }}</b>
            <span class="text-xs text-gray-600">{{ def.description }} ({{ Math.ceil(event.remaining) }} s)</span>
        </span>
    </p>
</template>
