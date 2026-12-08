<script setup lang="ts">
import FarmField from './components/FarmField.vue';
import PeasantSidebar from './components/PeasantSidebar.vue';
import ResourceBar from './components/ResourceBar.vue';
</script>

<template>
    <div class="min-h-screen flex flex-col">
        <ResourceBar />
        <div class="grid grid-cols-[1fr_280px] flex-1">
            <FarmField />
            <PeasantSidebar />
        </div>
    </div>
</template>
