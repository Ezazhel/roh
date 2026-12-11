<script setup lang="ts">
import { getActivePinia } from 'pinia';
import { ref } from 'vue';
import { exportSave, importSave, saveGame } from '@/core/save';
import { useSettingsStore } from '@/stores/settings';
import { formatAmount, NOTATIONS } from '@/utils/format';

const settings = useSettingsStore();
const pinia = getActivePinia()!;

const dialog = ref<HTMLDialogElement | null>(null);
const savedAt = ref<string | null>(null);
const exportCode = ref('');
const exportStatus = ref('');
const importCode = ref('');
const importError = ref('');

/** Examples shown next to each notation. */
const PREVIEWS = [123_456, 4.2e9];

function open() {
    exportCode.value = '';
    exportStatus.value = '';
    importError.value = '';
    dialog.value?.showModal();
}

function save() {
    const time = saveGame(pinia);
    savedAt.value = time === null ? null : new Date(time).toLocaleTimeString('fr-FR');
}

async function exportToClipboard() {
    exportCode.value = exportSave(pinia);
    try {
        await navigator.clipboard.writeText(exportCode.value);
        exportStatus.value = 'Code copié dans le presse-papiers.';
    } catch {
        // Clipboard refused (permissions, insecure context): the code stays selectable below.
        exportStatus.value = 'Copie impossible : sélectionne le code ci-dessous.';
    }
}

function importFromCode() {
    importError.value = '';
    if (!importCode.value.trim()) return;
    if (!confirm('Importer cette sauvegarde ? La partie en cours sera remplacée.')) return;
    const result = importSave(importCode.value);
    if (!result.ok) {
        importError.value = result.error;
        return;
    }
    location.reload();
}
</script>

<template>
    <button type="button" class="flex items-center gap-2 w-full px-3 py-2 rounded-sm border border-gray-300 bg-white text-sm hover:bg-gray-200 transition-colors"
        aria-haspopup="dialog" @click="open">
        <span aria-hidden="true">⚙️</span> Paramètres
    </button>

    <dialog ref="dialog" aria-labelledby="settings-title"
        class="m-auto w-[28rem] max-w-[95vw] rounded-md border border-gray-900 p-0 shadow-xl backdrop:bg-black/40">
        <div class="flex flex-col gap-4 p-4 text-sm">
            <header class="flex justify-between items-center">
                <h2 id="settings-title" class="text-lg font-bold">Paramètres</h2>
                <button type="button" class="px-2 rounded-sm hover:bg-gray-200" aria-label="Fermer" @click="dialog?.close()">✕</button>
            </header>

            <fieldset class="flex flex-col gap-1">
                <legend class="font-bold mb-1">Notation des nombres</legend>
                <p class="text-xs text-gray-600 mb-1">Les nombres s'écrivent en entier jusqu'à 100 000, puis avec la notation choisie.</p>
                <label v-for="notation in NOTATIONS" :key="notation.id"
                    class="flex items-center gap-2 px-2 py-1 rounded-sm cursor-pointer hover:bg-gray-100 has-checked:bg-gray-200">
                    <input v-model="settings.notation" type="radio" name="notation" :value="notation.id">
                    <span class="w-24">{{ notation.label }}</span>
                    <span class="text-xs text-gray-600 tabular-nums">
                        {{ PREVIEWS.map((value) => formatAmount(value, notation.id)).join(' · ') }}
                    </span>
                </label>
            </fieldset>

            <section class="flex flex-col gap-2" aria-labelledby="save-title">
                <h3 id="save-title" class="font-bold">Sauvegarde</h3>
                <p class="text-xs text-gray-600">Le jeu se sauvegarde aussi tout seul toutes les 10 secondes.</p>
                <div class="flex items-center gap-2">
                    <button type="button" class="px-3 py-1 rounded-sm font-bold bg-amber-300 border border-amber-500" @click="save">Sauvegarder</button>
                    <span v-if="savedAt" class="text-xs text-green-700" role="status">Sauvegardé à {{ savedAt }}</span>
                </div>

                <div class="flex flex-col gap-1">
                    <button type="button" class="self-start px-3 py-1 rounded-sm border border-gray-900 bg-white" @click="exportToClipboard">Exporter</button>
                    <span v-if="exportStatus" class="text-xs text-gray-600" role="status">{{ exportStatus }}</span>
                    <textarea v-if="exportCode" readonly rows="3" aria-label="Code de sauvegarde exporté"
                        class="w-full p-1 font-mono text-xs border border-gray-300 rounded-sm break-all"
                        :value="exportCode" @focus="($event.target as HTMLTextAreaElement).select()" />
                </div>

                <div class="flex flex-col gap-1">
                    <label for="import-code" class="text-xs text-gray-600">Coller un code de sauvegarde :</label>
                    <textarea id="import-code" v-model="importCode" rows="3"
                        class="w-full p-1 font-mono text-xs border border-gray-300 rounded-sm" />
                    <button type="button" class="self-start px-3 py-1 rounded-sm border border-gray-900 bg-white disabled:opacity-50"
                        :disabled="!importCode.trim()" @click="importFromCode">Importer</button>
                    <span v-if="importError" class="text-xs text-red-600" role="alert">{{ importError }}</span>
                </div>
            </section>
        </div>
    </dialog>
</template>
