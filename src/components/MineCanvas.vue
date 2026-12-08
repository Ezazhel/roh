<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';
import { BLOCKS } from '@/core/data/blocks';
import { blockAt, SURFACE_Y, type MoveResult } from '@/core/miner/mine';
import { useMinerStore } from '@/stores/miner';

const CELL = 40;
const VIEW_ROWS = 12;
/** Rows kept visible above the miner. */
const ROWS_ABOVE = 4;

const miner = useMinerStore();
const canvas = ref<HTMLCanvasElement | null>(null);
const message = ref('');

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
            context.fillStyle = y === SURFACE_Y ? '#bfe3f5' : BLOCKS[block].color;
            context.fillRect(x * CELL, row * CELL, CELL, CELL);
            if (block !== 'empty') {
                context.strokeStyle = 'rgba(0, 0, 0, 0.25)';
                context.strokeRect(x * CELL + 0.5, row * CELL + 0.5, CELL - 1, CELL - 1);
            }
        }
        if (y === SURFACE_Y) {
            context.fillStyle = '#5c9e3a';
            context.fillRect(0, (row + 1) * CELL - 4, mine.width * CELL, 4);
        }
    }

    if (mine.action) {
        const row = mine.action.y - topRow;
        context.fillStyle = 'rgba(255, 255, 255, 0.35)';
        context.fillRect(mine.action.x * CELL, row * CELL, CELL, CELL);
        context.fillStyle = '#f59e0b';
        context.fillRect(mine.action.x * CELL + 4, row * CELL + CELL - 8, (CELL - 8) * mine.action.progress, 4);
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
    window.removeEventListener('keydown', onKeyDown);
    if (frameId !== null) cancelAnimationFrame(frameId);
});
</script>

<template>
    <div class="flex flex-col items-center gap-2 py-4">
        <canvas ref="canvas" class="border border-gray-900 rounded-sm"
            :style="{ width: `${miner.mine.width * CELL}px`, height: `${VIEW_ROWS * CELL}px` }" />
        <p class="text-xs text-gray-500">Flèches ou QSD : gauche, droite, creuser vers le bas</p>
        <p class="text-sm text-red-600 min-h-5">{{ message }}</p>
    </div>
</template>
