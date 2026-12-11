<script setup lang="ts">
import { useDynastyStore } from '@/stores/dynasty';
import FarmField from './FarmField.vue';
import WateringCan from './WateringCan.vue';
import PeasantSidebar from './PeasantSidebar.vue';

const dynasty = useDynastyStore();
</script>

<template>
    <div class="grid grid-cols-[1fr_280px] flex-1">
        <div class="flex flex-col gap-2 py-4">
            <WateringCan v-if="dynasty.activeJob === 'peasant'" />
            <FarmField :passive="dynasty.activeJob !== 'peasant'" />
        </div>
        <PeasantSidebar />
    </div>
</template>
