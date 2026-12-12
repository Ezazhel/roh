<script setup lang="ts">
import { useDynastyStore } from '@/stores/dynasty';
import { usePeasantStore } from '@/stores/peasant';
import FarmField from './FarmField.vue';
import WateringCan from './WateringCan.vue';
import FarmEventBanner from './FarmEventBanner.vue';
import PeasantSidebar from './PeasantSidebar.vue';

const dynasty = useDynastyStore();
const peasant = usePeasantStore();
</script>

<template>
    <div class="grid grid-cols-[1fr_280px] flex-1">
        <div class="flex flex-col gap-2 py-4">
            <WateringCan v-if="dynasty.activeJob === 'peasant' && peasant.farm.wateringCan.owned" />
            <FarmEventBanner v-if="dynasty.activeJob === 'peasant'" />
            <FarmField :passive="dynasty.activeJob !== 'peasant'" />
        </div>
        <PeasantSidebar />
    </div>
</template>
