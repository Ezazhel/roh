<script setup lang="ts">
/**
 * A short text that rises and fades over its parent (which must be positioned), then emits `done`.
 * Display only: game feedback such as "Perfect !" or "+3".
 */
defineProps<{
    text: string;
    variant?: 'perfect' | 'good' | 'golden' | 'gain';
    /** Vertical start, in % of the parent's height from the top */
    top?: number;
}>();
defineEmits<{ done: [] }>();
</script>

<template>
    <span class="floating-text pointer-events-none absolute left-1/2 z-10 whitespace-nowrap font-bold drop-shadow-[0_1px_0_rgba(255,255,255,0.9)]"
        :class="{
            'text-xl text-amber-500': variant === 'perfect',
            'text-base text-green-600': variant === 'good',
            'text-sm text-yellow-700': variant === 'golden',
            'text-sm text-gray-800': !variant || variant === 'gain',
        }"
        :style="{ top: `${top ?? 35}%` }"
        aria-hidden="true"
        @animationend="$emit('done')">
        {{ text }}
    </span>
</template>

<style scoped>
.floating-text {
    animation: float-up 900ms ease-out forwards;
}

@keyframes float-up {
    0% { transform: translate(-50%, 8px) scale(0.8); opacity: 0; }
    15% { transform: translate(-50%, 0) scale(1.1); opacity: 1; }
    30% { transform: translate(-50%, -4px) scale(1); }
    100% { transform: translate(-50%, -36px) scale(1); opacity: 0; }
}

@media (prefers-reduced-motion: reduce) {
    .floating-text {
        animation: fade 900ms linear forwards;
    }

    @keyframes fade {
        0%, 70% { transform: translateX(-50%); opacity: 1; }
        100% { transform: translateX(-50%); opacity: 0; }
    }
}
</style>
