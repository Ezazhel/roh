<script setup lang="ts">
import { useResourcesStore } from '@/stores/resources';
import { useFormat } from '@/composables/useFormat';

const resources = useResourcesStore();
const formatAmount = useFormat();
</script>

<template>
    <div class="flex gap-4 px-4 py-2 border-b border-gray-300 text-sm tabular-nums">
        <span><b>Graines</b> {{ formatAmount(resources.seeds) }}</span>
        <span v-if="resources.dirt"><b>Terre</b> {{ formatAmount(resources.dirt) }}</span>
        <span v-if="resources.stone"><b>Pierre</b> {{ formatAmount(resources.stone) }}</span>
        <span v-if="resources.ore"><b>Minerai</b> {{ formatAmount(resources.ore) }}</span>
    </div>
</template>
