<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue';
import { gameBus } from '@/core/bus';
import { useFormat } from '@/composables/useFormat';
import FloatingText from './FloatingText.vue';
import ExpeditionRecap from './ExpeditionRecap.vue';
import { useItemDetailStore } from '@/stores/itemDetail';
import { useDynastyStore } from '@/stores/dynasty';
import { useResourcesStore } from '@/stores/resources';
import { HAND_OVER } from '@/core/generation';
import { formatPercent } from '@/utils/format';
import { BLOCKS, MINED_BLOCKS } from '@/core/data/blocks';
import { resourceName } from '@/core/data/resources';
import { blockAt, isAtSurface, lightAt, SURFACE_Y, type MoveResult } from '@/core/miner/mine';
import ProgressBar from './ProgressBar.vue';
import { useMinerStore } from '@/stores/miner';

const CELL = 48;
/** Colour of the cells the lantern does not reach. */
const DARKNESS = '#0b0b0f';
const VIEW_ROWS = 11;
/** Rows kept visible above the miner. */
const ROWS_ABOVE = 4;

const miner = useMinerStore();
const canvas = ref<HTMLCanvasElement | null>(null);
const message = ref('');

const format = useFormat();
const minedBlocks = MINED_BLOCKS;
const underground = computed(() => !isAtSurface(miner.mine));
/** Underground without the energy for one more hit: the only way on is out. */
const exhausted = computed(() => underground.value && !miner.mine.action && miner.mine.energy < miner.stats.hitEnergy);
/** The first mine row drawn at the top of the canvas. */
const topRow = computed(() => Math.max(SURFACE_Y, miner.mine.player.y - ROWS_ABOVE));

/** Texts rising over a cell of the mine (lucky hits). Display only. */
interface CellText { id: number, text: string, x: number, y: number, variant: 'perfect' | 'golden' | 'gain', top: number }
const cellTexts = reactive<CellText[]>([]);
let nextTextId = 0;
const stopHits = gameBus.on('pickaxeHit', (hit) => {
    const action = miner.mine.action;
    if (!hit.lucky) return;
    // The block may have broken on this hit: the miner now stands where it was.
    const { x, y } = action ?? miner.mine.player;
    cellTexts.push({ id: nextTextId++, text: 'Coup chanceux !', x, y, variant: 'perfect', top: -10 });
});
// What a broken block gave, over the cell the miner just stepped into.
const stopLoot = gameBus.on('blockMined', ({ loot }) => {
    const { x, y } = miner.mine.player;
    const parts = [`+${format(loot.soil)} terre`];
    if (loot.drop) parts.push(`+${format(loot.drop.amount)} ${resourceName(loot.drop.resource, loot.drop.amount)}`);
    cellTexts.push({ id: nextTextId++, text: parts.join(' '), x, y, variant: 'gain', top: 20 });
    if (loot.doubled) cellTexts.push({ id: nextTextId++, text: 'Butin doublé !', x, y, variant: 'golden', top: -30 });
});
const stopTired = gameBus.on('minerTired', () => (message.value = "Plus assez d'énergie pour frapper"));
function removeText(id: number) {
    const index = cellTexts.findIndex((text) => text.id === id);
    if (index >= 0) cellTexts.splice(index, 1);
}

const itemDetail = useItemDetailStore();
const dynasty = useDynastyStore();
const resources = useResourcesStore();
/** The miner's goal: copper for the forge. */
const goal = HAND_OVER.miner!;
const resting = computed(() => dynasty.activeJob !== 'miner');
/** The pickaxe in the detail panel, with what the upgrades add to its hits. */
function showPickaxe() {
    const pickaxe = miner.pickaxeDef;
    const { stats } = miner;
    itemDetail.show({
        name: pickaxe.name,
        quality: pickaxe.quality,
        kind: 'Pioche',
        stats: [
            [`${format(pickaxe.damage)} dégât`, `${format(pickaxe.hitTime)} s par coup`],
            [`${format(pickaxe.damage / pickaxe.hitTime)} dégât par seconde`, `${format(stats.hitEnergy)} énergie par coup`],
        ],
        lines: [
            ...(stats.luckyHitChance > 0 ? [`${formatPercent(stats.luckyHitChance)} de chance de frapper double`] : []),
            ...(stats.doubleLootChance > 0 ? [`${formatPercent(stats.doubleLootChance)} de chance de butin doublé`] : []),
        ],
        description: pickaxe.description,
    });
}

function leave() {
    miner.exitMine();
    message.value = '';
}

const KEYS: Record<string, [number, number]> = {
    ArrowLeft: [-1, 0], q: [-1, 0], a: [-1, 0],
    ArrowRight: [1, 0], d: [1, 0],
    ArrowDown: [0, 1], s: [0, 1],
    ArrowUp: [0, -1], z: [0, -1], w: [0, -1],
};
const MESSAGES: Partial<Record<MoveResult, string>> = {
    tired: "Pas assez d'énergie pour ce bloc",
};
const NO_CLIMB = 'On ne remonte pas : utilise « Sortir de la mine »';

function onKeyDown(event: KeyboardEvent) {
    if (miner.recap) return; // the recap covers the mine until it is closed
    const direction = KEYS[event.key] ?? KEYS[event.key.toLowerCase()];
    if (!direction) return;
    event.preventDefault();
    const result = miner.move(direction[0], direction[1]);
    if (result === 'busy') return;
    message.value = result === 'blocked' && direction[1] < 0 ? NO_CLIMB : MESSAGES[result] ?? '';
}

/** Draws the mine from the state; the canvas keeps no game state of its own. */
function draw() {
    const context = canvas.value?.getContext('2d');
    if (!context) return;
    const { mine } = miner;
    const topRow = Math.max(SURFACE_Y, mine.player.y - ROWS_ABOVE);

    context.clearRect(0, 0, mine.width * CELL, VIEW_ROWS * CELL);
    for (let row = 0; row < VIEW_ROWS; row++) {
        const y = topRow + row;
        for (let x = 0; x < mine.width; x++) {
            const block = blockAt(mine, x, y) ?? 'empty';
            const light = lightAt(mine, x, y, miner.stats.lightRadius);
            if (light === 'dark') {
                context.fillStyle = DARKNESS;
                context.fillRect(x * CELL, row * CELL, CELL, CELL);
                continue;
            }
            context.fillStyle = y === SURFACE_Y ? '#bfe3f5' : BLOCKS[block].color;
            context.fillRect(x * CELL, row * CELL, CELL, CELL);
            if (block !== 'empty') {
                context.strokeStyle = 'rgba(0, 0, 0, 0.25)';
                context.strokeRect(x * CELL + 0.5, row * CELL + 0.5, CELL - 1, CELL - 1);
            }
            if (light === 'dim') {
                context.fillStyle = 'rgba(11, 11, 15, 0.65)';
                context.fillRect(x * CELL, row * CELL, CELL, CELL);
                // Copper glints in the half-light.
                if (block === 'copper') {
                    context.fillStyle = 'rgba(255, 170, 90, 0.9)';
                    context.fillRect(x * CELL + CELL / 2 - 3, row * CELL + CELL / 2 - 3, 6, 6);
                }
            }
        }
        if (y === SURFACE_Y) {
            context.fillStyle = '#5c9e3a';
            context.fillRect(0, (row + 1) * CELL - 4, mine.width * CELL, 4);
        }
    }

    if (mine.action) {
        const { x, y, hp, hitProgress } = mine.action;
        const row = y - topRow;
        const maxHp = BLOCKS[blockAt(mine, x, y) ?? 'empty'].hp || 1;
        context.fillStyle = 'rgba(255, 255, 255, 0.35)';
        context.fillRect(x * CELL, row * CELL, CELL, CELL);
        // Hp left (red) and the swing toward the next hit (amber).
        context.fillStyle = 'rgba(0, 0, 0, 0.5)';
        context.fillRect(x * CELL + 4, row * CELL + 4, CELL - 8, 5);
        context.fillStyle = '#ef4444';
        context.fillRect(x * CELL + 4, row * CELL + 4, (CELL - 8) * Math.max(hp, 0) / maxHp, 5);
        context.fillStyle = '#f59e0b';
        context.fillRect(x * CELL + 4, row * CELL + CELL - 8, (CELL - 8) * Math.min(hitProgress, 1), 4);
    }

    const playerRow = mine.player.y - topRow;
    context.fillStyle = '#facc15';
    context.fillRect(mine.player.x * CELL + 8, playerRow * CELL + 6, CELL - 16, CELL - 10);
    context.strokeStyle = '#78350f';
    context.strokeRect(mine.player.x * CELL + 8.5, playerRow * CELL + 6.5, CELL - 17, CELL - 11);
}

let frameId: number | null = null;
function loop() {
    draw();
    frameId = requestAnimationFrame(loop);
}

onMounted(() => {
    const element = canvas.value;
    if (element) {
        const ratio = window.devicePixelRatio || 1;
        element.width = miner.mine.width * CELL * ratio;
        element.height = VIEW_ROWS * CELL * ratio;
        element.getContext('2d')?.scale(ratio, ratio);
    }
    window.addEventListener('keydown', onKeyDown);
    loop();
});

onUnmounted(() => {
    stopHits();
    stopLoot();
    stopTired();
    window.removeEventListener('keydown', onKeyDown);
    if (frameId !== null) cancelAnimationFrame(frameId);
});
</script>

<template>
    <div class="flex flex-col items-center gap-2 py-4">
        <ExpeditionRecap v-if="miner.recap" :recap="miner.recap" :style="{ width: `${miner.mine.width * CELL}px`, minHeight: `${VIEW_ROWS * CELL}px` }"
            @close="miner.closeRecap()" />
        <div v-show="!miner.recap" class="flex items-center gap-2">
        <div class="relative">
            <canvas ref="canvas" class="block border border-gray-900 rounded-sm"
                :style="{ width: `${miner.mine.width * CELL}px`, height: `${VIEW_ROWS * CELL}px` }" />
            <div v-for="text in cellTexts" :key="text.id" class="absolute pointer-events-none"
                :style="{ left: `${text.x * CELL}px`, top: `${(text.y - topRow) * CELL}px`, width: `${CELL}px`, height: `${CELL}px` }">
                <FloatingText :text="text.text" :variant="text.variant" :top="text.top" @done="removeText(text.id)" />
            </div>
        </div>
        <!-- Elevator: choose where the next descent starts. -->
        <div v-if="miner.elevatorStops.length" class="flex flex-col items-center gap-1 w-20 text-xs text-center" role="group" aria-labelledby="elevator-title">
            <b id="elevator-title">Ascenseur</b>
            <button type="button" class="w-10 h-10 rounded-sm border border-gray-900 bg-white text-lg disabled:opacity-40"
                aria-label="Départ moins profond" :disabled="!isAtSurface(miner.mine) || miner.startStop === 0" @click="miner.chooseStop(-1)">▲</button>
            <span class="tabular-nums" aria-live="polite">{{ miner.startDepth ? `Profondeur ${miner.startDepth}` : 'Surface' }}</span>
            <button type="button" class="w-10 h-10 rounded-sm border border-gray-900 bg-white text-lg disabled:opacity-40"
                aria-label="Départ plus profond" :disabled="!isAtSurface(miner.mine) || miner.startStop >= miner.elevatorStops.length" @click="miner.chooseStop(1)">▼</button>
            <span v-if="isAtSurface(miner.mine) && miner.startDepth" class="text-gray-600">Descends (↓) pour prendre l'ascenseur</span>
        </div>
        </div>
        <p v-if="resting" class="text-sm text-gray-600" :style="{ width: `${miner.mine.width * CELL}px` }">
            <b>Mine au repos</b> : le mineur a passé la main, elle ne produit plus rien.
        </p>
        <div v-else class="rounded-sm border border-gray-900 bg-white p-2 flex flex-col gap-1 text-sm" :style="{ width: `${miner.mine.width * CELL}px` }">
            <div class="flex justify-between items-baseline">
                <b>🎯 Objectif : {{ format(goal.amount) }} {{ resourceName(goal.resource, goal.amount) }}</b>
                <span class="text-xs tabular-nums">{{ format(Math.min(resources[goal.resource], goal.amount)) }} / {{ format(goal.amount) }}</span>
            </div>
            <ProgressBar :progress="Math.min(resources[goal.resource] / goal.amount, 1)" />
            <span class="text-xs text-gray-600">Les filons de cuivre commencent à la profondeur 8. Avec le cuivre, ton enfant deviendra forgeron.</span>
            <button v-if="dynasty.canAdvance" type="button"
                class="mt-1 px-3 py-2 rounded-sm font-bold bg-amber-300 border border-amber-500"
                @click="dynasty.advanceGeneration()">
                Passer la main
            </button>
        </div>
        <div v-if="!resting" class="grid grid-cols-[1fr_auto] gap-2 text-sm" :style="{ width: `${miner.mine.width * CELL}px` }">
            <button v-if="exhausted" type="button"
                class="px-3 py-2 rounded-sm font-bold bg-sky-200 border border-sky-500 hover:bg-sky-300"
                @click="leave">
                Plus d'énergie : sortir de la mine
                <span class="block text-xs font-normal">La mine change à chaque expédition</span>
            </button>
            <div v-else class="rounded-sm border border-gray-900 bg-white p-2 flex flex-col gap-1">
                <div class="flex justify-between">
                    <b>Énergie</b>
                    <span class="tabular-nums">{{ miner.mine.energy.toFixed(1) }} / {{ miner.stats.energyMax.toFixed(0) }}</span>
                </div>
                <ProgressBar :progress="miner.mine.energy / miner.stats.energyMax" />
                <span class="text-xs text-gray-600">+{{ miner.stats.energyRegen.toFixed(1) }}/s, seulement à la surface</span>
            </div>
            <div class="rounded-sm border border-gray-900 bg-white p-2 flex flex-col gap-1 min-w-32">
                <div><b>Profondeur</b> <span class="tabular-nums">{{ miner.mine.player.y + 1 }}</span></div>
                <div class="text-xs text-gray-600">Record : {{ miner.mine.deepest }}</div>
                <button v-if="underground && !exhausted" type="button" class="text-xs text-sky-700 underline text-left" @click="leave">
                    Sortir de la mine
                </button>
            </div>
        </div>
        <button type="button" class="text-xs font-bold underline decoration-dotted cursor-help"
            :style="{ color: '#6b7aa6' }" aria-describedby="item-detail"
            @mouseenter="showPickaxe" @focus="showPickaxe" @mouseleave="itemDetail.hide()" @blur="itemDetail.hide()">
            ⛏️ {{ miner.pickaxeDef.name }}
        </button>
        <ul class="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-gray-700" :style="{ width: `${miner.mine.width * CELL}px` }" aria-label="Légende">
            <li v-for="block in minedBlocks" :key="block.id" class="flex items-center gap-1">
                <span class="inline-block w-3 h-3 rounded-xs border border-black/25" :style="{ background: block.color }" />
                {{ block.name }} : {{ block.hp }} PV
            </li>
        </ul>
        <p class="text-xs text-gray-500">Flèches ou QSD : gauche, droite, creuser vers le bas</p>
        <p class="text-sm text-red-600 min-h-5">{{ message }}</p>
    </div>
</template>
