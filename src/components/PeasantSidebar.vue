<script setup lang="ts">
import { SEEDS } from '@/core/data/seeds';
import { GENERATION_THRESHOLD } from '@/core/generation';
import { computed } from 'vue';
import { farmModifiers, masteryLevel, passiveSeedsPerSecond } from '@/core/peasant/farm';
import { goldenSeedChance, growthTime, harvestYield } from '@/core/peasant/mastery';
import { farmBonusLines } from '@/core/peasant/bonuses';
import { usePeasantStore } from '@/stores/peasant';
import { useResourcesStore } from '@/stores/resources';
import { useDynastyStore } from '@/stores/dynasty';
import PeasantUpgrades from './PeasantUpgrades.vue';
import ProgressBar from './ProgressBar.vue';
import SettingsPanel from './SettingsPanel.vue';
import SidebarMenu from './SidebarMenu.vue';
import { useFormat } from '@/composables/useFormat';
import type { SidebarTab } from './sidebarMenu';

const TABS: SidebarTab<'seeds' | 'upgrades' | 'stats' | 'settings'>[] = [
    { id: 'seeds', label: 'Graines', icon: '🌱' },
    { id: 'upgrades', label: 'Améliorations', icon: '⬆️' },
    { id: 'stats', label: 'Stats', icon: '📊' },
    { id: 'settings', label: 'Paramètres', icon: '⚙️' },
];

const peasant = usePeasantStore();
const resources = useResourcesStore();
const dynasty = useDynastyStore();
const format = useFormat();

const level = (seedId: string) => masteryLevel(peasant.farm, seedId);
const exp = (seedId: string) => peasant.farm.mastery[seedId]?.exp ?? 0;
/** "1 graine toutes les 2 min 05 s" reads better than 0.008 graines/s. */
const passiveText = computed(() => {
    const perSecond = passiveSeedsPerSecond(peasant.farm);
    if (perSecond <= 0) return dynasty.activeJob === 'peasant' ? 'Rien : chaque graine plantée la nourrit' : 'Rien : aucune graine plantée';
    const seconds = Math.round(1 / perSecond);
    if (seconds < 60) return `1 graine toutes les ${seconds} s`;
    const rest = seconds % 60;
    return `1 graine toutes les ${Math.floor(seconds / 60)} min${rest ? ` ${String(rest).padStart(2, '0')} s` : ''}`;
});
const plantedText = computed(() => {
    const parts = SEEDS.filter((seed) => peasant.farm.planted[seed.id]).map((seed) => `${seed.name} : ${peasant.farm.planted[seed.id]}`);
    return parts.length ? `Graines plantées : ${parts.join(', ')}` : '';
});
const modifiers = computed(() => farmModifiers(peasant.farm));
/** Every bonus of the farm, sources added up. */
const bonuses = computed(() => farmBonusLines(modifiers.value));
</script>

<template>
    <SidebarMenu :tabs="TABS">
      <template #seeds>
        <div class="rounded-sm border border-gray-900 bg-white p-2 text-sm">
            <template v-if="dynasty.activeJob === 'peasant'">
                <div>Production passive si tu passes la main :</div>
                <div class="font-bold">{{ passiveText }}</div>
                <div class="text-xs text-gray-600">{{ plantedText }}</div>
                <button class="mt-2 w-full px-3 py-2 rounded-sm font-bold bg-amber-300 border border-amber-500 disabled:opacity-50"
                    :disabled="!dynasty.canAdvance" @click="dynasty.advanceGeneration()">
                    Passer la main
                    <span v-if="!dynasty.canAdvance" class="block text-xs font-normal">{{ GENERATION_THRESHOLD }} graines requises</span>
                </button>
            </template>
            <template v-else>
                <div>Ferme passive</div>
                <div class="font-bold">{{ passiveText }}</div>
                <div class="text-xs text-gray-600">{{ plantedText }}</div>
            </template>
        </div>
        <template v-for="seed in SEEDS" :key="seed.id">
            <button v-if="peasant.farm.unlocked.includes(seed.id)"
                class="flex flex-col gap-1 text-left px-3 py-2 rounded-sm border border-gray-900 bg-white shadow hover:shadow-md transition-shadow data-[selected=true]:bg-gray-300"
                :data-selected="peasant.selectedSeedId === seed.id"
                @click="peasant.selectSeed(seed.id)">
                <span class="flex justify-between items-center">
                    <span class="font-bold">Graine {{ seed.name }}</span>
                    <span class="group relative text-xs text-gray-500 bg-gray-200 rounded-full px-2 py-1 cursor-help">
                        Niv. {{ level(seed.id) }}
                        <span role="tooltip"
                            class="hidden group-hover:flex flex-col gap-1 absolute right-0 top-full mt-1 z-20 w-64 p-2 rounded-sm bg-gray-900 text-white text-xs font-normal shadow-lg">
                            <b>Paliers de {{ seed.name }}</b>
                            <span class="text-gray-300">S'appliquent à toutes les récoltes de la ferme.</span>
                            <span v-for="milestone in seed.milestones" :key="milestone.level"
                                :class="milestone.level <= level(seed.id) ? 'text-green-300' : 'text-gray-300'">
                                {{ milestone.level <= level(seed.id) ? '✓' : '○' }} Niv. {{ milestone.level }} : {{ milestone.description }}
                            </span>
                            <span class="text-gray-400">Prochain niveau : {{ exp(seed.id) }} / {{ seed.expToNextLevel(level(seed.id)) }} récoltes</span>
                        </span>
                    </span>
                </span>
                <span class="text-xs text-gray-600">
                    {{ format(harvestYield(seed, level(seed.id), modifiers)) }} graines en {{ format(growthTime(seed, modifiers)) }} s
                    <template v-if="goldenSeedChance(modifiers) > 0">({{ (Math.round(goldenSeedChance(modifiers) * 1000) / 10).toLocaleString('fr-FR') }} % dorée)</template>
                </span>
                <ProgressBar :progress="exp(seed.id) / seed.expToNextLevel(level(seed.id))" />
            </button>
            <button v-else
                class="px-3 py-2 rounded-sm border border-dashed border-gray-500 text-left disabled:opacity-50"
                :disabled="resources.seeds < seed.unlockCost"
                @click="peasant.unlockSeed(seed.id)">
                <span class="font-bold">Graine {{ seed.name }}</span>
                <span class="block text-xs">Débloquer : {{ format(seed.unlockCost) }} graines</span>
            </button>
        </template>
      </template>
      <template #upgrades>
        <PeasantUpgrades />
      </template>
      <template #stats>
        <section class="rounded-sm border border-gray-900 bg-white p-2 text-sm flex flex-col gap-1" aria-labelledby="farm-bonus-title">
            <h2 id="farm-bonus-title" class="font-bold">Bonus</h2>
            <ul v-if="bonuses.length" class="flex flex-col gap-1 text-xs text-green-700">
                <li v-for="line in bonuses" :key="line">{{ line }}</li>
            </ul>
            <p v-else class="text-xs text-gray-500">Aucun : monte la maîtrise des graines ou achète des améliorations.</p>
        </section>
      </template>
      <template #settings>
        <SettingsPanel />
      </template>
    </SidebarMenu>
</template>
