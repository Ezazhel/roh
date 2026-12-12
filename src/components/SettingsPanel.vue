<script setup lang="ts">
import { getActivePinia } from 'pinia';
import { ref } from 'vue';
import { exportSave, importSave, saveGame } from '@/core/save';
import { useSettingsStore } from '@/stores/settings';
import { formatAmount, NOTATIONS } from '@/utils/format';

const settings = useSettingsStore();
const pinia = getActivePinia()!;

const savedAt = ref<string | null>(null);
const exportCode = ref('');
const exportStatus = ref('');
const importCode = ref('');
const importError = ref('');

/** Examples shown next to each notation. */
const PREVIEWS = [123_456, 4.2e9];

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
    <div class="flex flex-col gap-4 text-sm">
        <h2 class="text-lg font-bold">Paramètres</h2>

        <div class="flex flex-col gap-1">
            <label for="notation" class="font-bold">Notation des nombres</label>
            <select id="notation" v-model="settings.notation"
                class="px-2 py-1 rounded-sm border border-gray-900 bg-white">
                <option v-for="notation in NOTATIONS" :key="notation.id" :value="notation.id">
                    {{ notation.label }} ({{ PREVIEWS.map((value) => formatAmount(value, notation.id)).join(' · ') }})
                </option>
            </select>
            <p class="text-xs text-gray-600">Les nombres s'écrivent en entier jusqu'à 100 000, puis avec la notation choisie.</p>
        </div>

        <label class="flex items-center gap-2">
            <input v-model="settings.showExpeditionRecap" type="checkbox" class="w-4 h-4" />
            Afficher le bilan à la sortie de la mine
        </label>

        <section class="flex flex-col gap-2" aria-labelledby="save-title">
            <h3 id="save-title" class="font-bold">Sauvegarde</h3>
            <p class="text-xs text-gray-600">Le jeu se sauvegarde aussi tout seul toutes les 10 secondes.</p>
            <div class="flex flex-wrap items-center gap-2">
                <button type="button" class="px-3 py-1 rounded-sm font-bold bg-amber-300 border border-amber-500" @click="save">Sauvegarder</button>
                <span v-if="savedAt" class="text-xs text-green-700" role="status">Sauvegardé à {{ savedAt }}</span>
            </div>

            <div class="flex flex-col gap-1">
                <button type="button" class="self-start px-3 py-1 rounded-sm border border-gray-900 bg-white" @click="exportToClipboard">Exporter</button>
                <span v-if="exportStatus" class="text-xs text-gray-600" role="status">{{ exportStatus }}</span>
                <textarea v-if="exportCode" readonly rows="3" aria-label="Code de sauvegarde exporté"
                    class="w-full p-1 font-mono text-xs border border-gray-300 rounded-sm bg-white break-all"
                    :value="exportCode" @focus="($event.target as HTMLTextAreaElement).select()" />
            </div>

            <div class="flex flex-col gap-1">
                <label for="import-code" class="text-xs text-gray-600">Coller un code de sauvegarde :</label>
                <textarea id="import-code" v-model="importCode" rows="3"
                    class="w-full p-1 font-mono text-xs border border-gray-300 rounded-sm bg-white" />
                <button type="button" class="self-start px-3 py-1 rounded-sm border border-gray-900 bg-white disabled:opacity-50"
                    :disabled="!importCode.trim()" @click="importFromCode">Importer</button>
                <span v-if="importError" class="text-xs text-red-600" role="alert">{{ importError }}</span>
            </div>
        </section>
    </div>
</template>
