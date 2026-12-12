<script setup lang="ts">
import { watch } from 'vue';
import { NOTIFICATION_DURATION, type NotificationKind } from '@/core/notifications';
import { useNotificationsStore } from '@/stores/notifications';

const notifications = useNotificationsStore();

const STYLE: Record<NotificationKind, { icon: string, label: string, classes: string }> = {
    achievement: { icon: '🏆', label: 'Succès', classes: 'border-amber-500 bg-amber-50' },
    milestone: { icon: '⭐', label: 'Palier', classes: 'border-violet-500 bg-violet-50' },
    discovery: { icon: '🌱', label: 'Découverte', classes: 'border-green-600 bg-green-50' },
};

// Each pop-up leaves by itself after a while; the × closes it sooner.
const timers = new Map<number, ReturnType<typeof setTimeout>>();
watch(() => notifications.queue.items.map((item) => item.id), (ids) => {
    for (const id of ids) {
        if (!timers.has(id)) timers.set(id, setTimeout(() => close(id), NOTIFICATION_DURATION * 1000));
    }
}, { immediate: true });

function close(id: number) {
    clearTimeout(timers.get(id));
    timers.delete(id);
    notifications.dismiss(id);
}
</script>

<template>
    <div class="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-72 pointer-events-none" role="status" aria-live="polite">
        <TransitionGroup name="toast">
            <div v-for="item in notifications.queue.items" :key="item.id"
                class="pointer-events-auto flex gap-2 items-start rounded-sm border-2 p-3 shadow-lg text-sm"
                :class="STYLE[item.kind].classes">
                <span class="text-2xl leading-none" aria-hidden="true">{{ STYLE[item.kind].icon }}</span>
                <span class="flex-1 flex flex-col">
                    <span class="text-xs uppercase tracking-wide text-gray-600">{{ STYLE[item.kind].label }}</span>
                    <b>{{ item.title }}</b>
                    <span class="text-xs text-gray-700">{{ item.text }}</span>
                </span>
                <button type="button" class="text-gray-500 hover:text-gray-900 leading-none px-1" aria-label="Fermer" @click="close(item.id)">×</button>
            </div>
        </TransitionGroup>
    </div>
</template>

<style scoped>
.toast-enter-active,
.toast-leave-active {
    transition: opacity 250ms ease, transform 250ms ease;
}
.toast-enter-from {
    opacity: 0;
    transform: translateY(12px) scale(0.96);
}
.toast-leave-to {
    opacity: 0;
    transform: translateX(24px);
}
@media (prefers-reduced-motion: reduce) {
    .toast-enter-active,
    .toast-leave-active {
        transition: opacity 150ms;
    }
    .toast-enter-from,
    .toast-leave-to {
        transform: none;
    }
}
</style>
