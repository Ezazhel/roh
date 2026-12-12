<script setup lang="ts">
import { SEEDS } from '@/core/data/seeds';
import { GENERATION_THRESHOLD, INHERITANCE_RATE, inheritedSeeds } from '@/core/generation';
import { computed } from 'vue';
import { farmModifiers, masteryLevel } from '@/core/peasant/farm';
import { goldenSeedChance, growthTime, harvestYield } from '@/core/peasant/mastery';
import { farmBonusLines } from '@/core/peasant/bonuses';
import { dryingTime } from '@/core/peasant/watering';
import { usePeasantStore } from '@/stores/peasant';
import { useResourcesStore } from '@/stores/resources';
import { useDynastyStore } from '@/stores/dynasty';
import UpgradeList from './UpgradeList.vue';
import { FARM_UPGRADES } from '@/core/data/upgrades';
import ProgressBar from './ProgressBar.vue';
import SettingsPanel from './SettingsPanel.vue';
import VillageOrders from './VillageOrders.vue';
import SidebarMenu from './SidebarMenu.vue';
import { useFormat } from '@/composables/useFormat';
import { formatPercent } from '@/utils/format';
import type { SidebarTab } from './sidebarMenu';

const TABS: SidebarTab<'seeds' | 'orders' | 'upgrades' | 'stats' | 'settings'>[] = [
    { id: 'seeds', label: 'Graines', icon: '🌱' },
    { id: 'orders', label: 'Commandes', icon: '📜' },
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
                <div class="flex justify-between items-baseline">
                    <b>🎯 Objectif : {{ format(GENERATION_THRESHOLD) }} graines</b>
                    <span class="text-xs tabular-nums">{{ format(Math.min(resources.seeds, GENERATION_THRESHOLD)) }} / {{ format(GENERATION_THRESHOLD) }}</span>
                </div>
                <ProgressBar :progress="Math.min(resources.seeds / GENERATION_THRESHOLD, 1)" />
                <div class="text-xs text-gray-600 mb-2">Réunis-les pour passer la main : ton enfant deviendra mineur.</div>
                <div>Héritage si tu passes la main :</div>
                <div class="font-bold">{{ format(inheritedSeeds(peasant.farm)) }} graines</div>
                <div class="text-xs text-gray-600">
                    {{ formatPercent(INHERITANCE_RATE) }} des {{ format(peasant.farm.harvested) }} graines récoltées.
                    Les graines en main sont perdues.
                </div>
                <button class="mt-2 w-full px-3 py-2 rounded-sm font-bold bg-amber-300 border border-amber-500 disabled:opacity-50"
                    :disabled="!dynasty.canAdvance" @click="dynasty.advanceGeneration()">
                    Passer la main
                    <span v-if="!dynasty.canAdvance" class="block text-xs font-normal">{{ GENERATION_THRESHOLD }} graines requises</span>
                </button>
            </template>
            <template v-else>
                <div class="font-bold">Ferme au repos</div>
                <div class="text-xs text-gray-600">Elle ne produit plus rien depuis que le paysan a passé la main.</div>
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
                    <span v-if="peasant.farm.masteryEnabled" class="group relative text-xs text-gray-500 bg-gray-200 rounded-full px-2 py-1 cursor-help">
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
                <span v-if="seed.discovery" class="text-xs text-amber-800">⛏️ Trouvée par le mineur</span>
                <span v-if="seed.neighbourBonus" class="text-xs text-violet-700">✨ Voisins : {{ seed.neighbourBonus.description }}</span>
                <ProgressBar v-if="peasant.farm.masteryEnabled" :progress="exp(seed.id) / seed.expToNextLevel(level(seed.id))" />
            </button>
            <div v-else class="px-3 py-2 rounded-sm border border-dashed border-gray-500 text-left text-gray-600">
                <span class="font-bold">Graine {{ seed.name }} : inconnue</span>
                <span v-if="seed.discovery" class="block text-xs">{{ seed.discovery.hint }} Elle servira à la prochaine génération de paysans.</span>
            </div>
        </template>
      </template>
      <template #upgrades>
        <UpgradeList :upgrades="FARM_UPGRADES" :levels="peasant.farm.upgrades" :revealed="peasant.farm.revealedUpgrades"
            @buy="peasant.buyUpgrade" />
      </template>
      <template #stats>
        <section class="rounded-sm border border-gray-900 bg-white p-2 text-sm flex flex-col gap-1" aria-labelledby="farm-bonus-title">
            <h2 id="farm-bonus-title" class="font-bold">Bonus</h2>
            <ul v-if="bonuses.length" class="flex flex-col gap-1 text-xs text-green-700">
                <li v-for="line in bonuses" :key="line">{{ line }}</li>
            </ul>
            <p v-else class="text-xs text-gray-500">Aucun : monte la maîtrise des graines ou achète des améliorations.</p>
        </section>
        <section v-if="peasant.farm.wateringCan.owned" class="rounded-sm border border-gray-900 bg-white p-2 text-sm flex flex-col gap-1" aria-labelledby="farm-watering-title">
            <h2 id="farm-watering-title" class="font-bold">Arrosage</h2>
            <dl class="grid grid-cols-[1fr_auto] gap-x-2 gap-y-1 text-xs">
                <dt>Arrosoir</dt><dd class="text-right tabular-nums">{{ format(peasant.wateringStats.waterCanMax) }}</dd>
                <dt>Remplissage</dt><dd class="text-right tabular-nums">+{{ format(peasant.wateringStats.waterCanRefill) }}</dd>
                <dt>Eau par passage</dt><dd class="text-right tabular-nums">{{ format(peasant.wateringStats.waterCanWetAmount) }}</dd>
                <dt>Eau par point d'humidité</dt><dd class="text-right tabular-nums">{{ format(peasant.wateringStats.waterCanConsumption) }}</dd>
                <dt>Terre mouillée à</dt><dd class="text-right tabular-nums">{{ format(peasant.wateringStats.soilWaterMax) }}</dd>
                <dt>Mouillée, sèche en</dt><dd class="text-right tabular-nums">{{ format(dryingTime(peasant.wateringStats)) }} s</dd>
                <dt>Terre mouillée : pousse</dt><dd class="text-right tabular-nums">-{{ formatPercent(peasant.wateringStats.wetSoilGrowthTime) }}</dd>
                <dt>Terre mouillée : récolte</dt><dd class="text-right tabular-nums">+{{ format(peasant.wateringStats.wetSoilYield) }} graine</dd>
            </dl>
        </section>
      </template>
      <template #orders>
        <VillageOrders :board="peasant.farm" title="Commandes du village" hint="Récolte ce que le village demande pour une récompense."
            @claim="peasant.claimOrder" @reroll="peasant.rerollOrder" />
      </template>
      <template #settings>
        <SettingsPanel />
      </template>
    </SidebarMenu>
</template>
