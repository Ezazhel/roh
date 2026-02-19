<script setup lang="ts">
const props = defineProps<{
    progress: number;
}>();
</script>

<template>
    <div class="w-full h-4 bg-gray-200 rounded-sm overflow-hidden border border-gray-300">
        <div class="bg-green-500 h-8 w-0 transition-width ease-in-out" :style="{width: `${progress * 100}%`}"></div>
    </div>
</template>