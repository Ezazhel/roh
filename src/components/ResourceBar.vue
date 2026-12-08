<script setup lang="ts">
import { useResourcesStore } from '@/stores/resources';

const resources = useResourcesStore();
</script>

<template>
    <div class="flex gap-4 px-4 py-2 border-b border-gray-300 text-sm">
        <span><b>Graines</b> {{ Math.floor(resources.seeds) }}</span>
        <span v-if="resources.dirt"><b>Terre</b> {{ resources.dirt }}</span>
        <span v-if="resources.stone"><b>Pierre</b> {{ resources.stone }}</span>
        <span v-if="resources.ore"><b>Minerai</b> {{ resources.ore }}</span>
    </div>
</template>
