<script setup lang="ts">
import { ref, watch } from 'vue';
import type { JobId } from './core/generation';
import { useDynastyStore } from './stores/dynasty';
import MineCanvas from './components/MineCanvas.vue';
import MinerSidebar from './components/MinerSidebar.vue';
import PeasantView from './components/PeasantView.vue';
import ResourceBar from './components/ResourceBar.vue';
import NotificationToasts from './components/NotificationToasts.vue';
import ItemDetailPanel from './components/ItemDetailPanel.vue';
import BlacksmithView from './components/BlacksmithView.vue';

const dynasty = useDynastyStore();
const view = ref<JobId>(dynasty.activeJob);
// Follow the hand over to the new job.
watch(() => dynasty.activeJob, (job) => (view.value = job));

const TABS: { job: JobId, label: string }[] = [
    { job: 'peasant', label: 'Ferme' },
    { job: 'miner', label: 'Mine' },
    { job: 'blacksmith', label: 'Forge' },
];
</script>

<template>
    <div class="min-h-screen flex flex-col">
        <ResourceBar />
        <nav v-if="dynasty.isUnlocked('miner')" class="flex gap-1 px-4 pt-2 border-b border-gray-300">
            <button v-for="tab in TABS.filter((tab) => dynasty.isUnlocked(tab.job))" :key="tab.job"
                class="px-4 py-1 rounded-t-sm border border-b-0 border-gray-300 text-sm data-[active=true]:bg-gray-200 data-[active=true]:font-bold"
                :data-active="view === tab.job" @click="view = tab.job">
                {{ tab.label }}<span v-if="dynasty.activeJob !== tab.job" class="text-xs text-gray-500"> (au repos)</span>
            </button>
            <span class="ml-auto self-center text-xs text-gray-500">Génération {{ dynasty.dynasty.generation }}</span>
        </nav>
        <PeasantView v-if="view === 'peasant'" />
        <BlacksmithView v-else-if="view === 'blacksmith'" />
        <div v-else class="grid grid-cols-[1fr_280px] flex-1">
            <MineCanvas />
            <MinerSidebar />
        </div>
        <NotificationToasts />
        <ItemDetailPanel />
    </div>
</template>
