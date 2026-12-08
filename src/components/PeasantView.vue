<script setup lang="ts">
import { useDynastyStore } from '@/stores/dynasty';
import FarmField from './FarmField.vue';
import PeasantSidebar from './PeasantSidebar.vue';

const dynasty = useDynastyStore();
</script>

<template>
    <div class="grid grid-cols-[1fr_280px] flex-1">
        <FarmField :passive="dynasty.activeJob !== 'peasant'" />
        <PeasantSidebar />
    </div>
</template>
