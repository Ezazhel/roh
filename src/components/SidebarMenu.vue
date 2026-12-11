<script setup lang="ts" generic="T extends string">
import { computed } from 'vue';
import type { SidebarTab } from './sidebarMenu';

/**
 * A sidebar whose content is chosen by vertical tabs on its left edge.
 * Each tab's content is projected through the slot named after the tab id:
 * <SidebarMenu :tabs="[{ id: 'seeds', label: 'Graines' }]"><template #seeds>…</template></SidebarMenu>
 * The optional #footer slot stays at the bottom of the sidebar, whatever the tab.
 */
const props = defineProps<{ tabs: readonly SidebarTab<T>[] }>();
/** The open tab; optional, the first tab is open by default. */
const active = defineModel<T>('active');

const current = computed<T | undefined>(() => active.value ?? props.tabs[0]?.id);

function select(id: T) {
    active.value = id;
}

/** Arrow keys move between tabs, like a native tab list. */
function onKeyDown(event: KeyboardEvent, index: number) {
    const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = props.tabs[(index + step + props.tabs.length) % props.tabs.length];
    if (!next) return;
    select(next.id);
    (event.currentTarget as HTMLElement).parentElement?.querySelector<HTMLElement>(`[data-tab="${next.id}"]`)?.focus();
}
</script>

<template>
    <aside class="relative flex flex-col bg-gray-100 min-h-full">
        <nav role="tablist" aria-orientation="vertical" class="absolute right-full top-4 flex flex-col gap-1">
            <button v-for="(tab, index) in tabs" :key="tab.id" role="tab" :data-tab="tab.id"
                :aria-selected="current === tab.id" :tabindex="current === tab.id ? 0 : -1"
                class="flex flex-col items-center gap-1 px-2 py-3 rounded-l-md border border-r-0 border-gray-300 text-xs bg-gray-50 text-gray-600 hover:bg-gray-200 transition-colors aria-selected:bg-gray-100 aria-selected:text-gray-900 aria-selected:font-bold"
                @click="select(tab.id)" @keydown="onKeyDown($event, index)">
                <span v-if="tab.icon" aria-hidden="true">{{ tab.icon }}</span>
                <span class="[writing-mode:vertical-rl] rotate-180">{{ tab.label }}</span>
            </button>
        </nav>
        <div role="tabpanel" class="flex flex-col gap-2 p-4 flex-1">
            <slot v-if="current" :name="current" />
        </div>
        <footer v-if="$slots.footer" class="sticky bottom-0 p-4 pt-2 bg-gray-100 border-t border-gray-300">
            <slot name="footer" />
        </footer>
    </aside>
</template>
