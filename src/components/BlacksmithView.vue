<script setup lang="ts">
import { useResourcesStore } from '@/stores/resources';
import { useFormat } from '@/composables/useFormat';

const resources = useResourcesStore();
const format = useFormat();
</script>

<template>
    <section class="flex-1 flex flex-col items-center justify-center gap-3 p-8 text-center" aria-labelledby="forge-title">
        <span class="text-6xl" aria-hidden="true">⚒️</span>
        <h2 id="forge-title" class="text-xl font-bold">La forge</h2>
        <p class="max-w-md text-sm text-gray-700">
            Ton enfant est devenu forgeron. La forge ouvrira bientôt : il y améliorera la pioche du mineur et l'arrosoir du paysan.
        </p>
        <p class="text-sm"><b>Cuivre</b> {{ format(resources.copper) }} · <b>Minerai</b> {{ format(resources.ore) }} · <b>Pierre</b> {{ format(resources.stone) }}</p>
    </section>
</template>
