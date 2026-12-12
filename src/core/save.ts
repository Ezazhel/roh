import type { Pinia, StoreGeneric } from "pinia";
import { backfillPlanted } from "@/core/peasant/farm";
import { repairSoil } from "@/core/peasant/watering";
import { useDynastyStore } from "@/stores/dynasty";
import { useMinerStore } from "@/stores/miner";
import { usePeasantStore } from "@/stores/peasant";
import { useResourcesStore } from "@/stores/resources";
import { useSettingsStore } from "@/stores/settings";
import { NOTATIONS } from "@/utils/format";
import { repairMine } from "@/core/miner/mine";

const SAVE_KEY = 'legacies-save';
const SETTINGS_KEY = 'legacies-settings';
const SAVE_VERSION = 3;
const AUTOSAVE_INTERVAL = 10_000;

/** Stores that are saved. Their state must stay JSON friendly: no Map, Set, class or function. */
const SAVED_STORES = [useResourcesStore, usePeasantStore, useDynastyStore, useMinerStore];

interface SaveFile {
    version: number,
    savedAt: number,
    stores: Record<string, unknown>,
}

/** Set before reloading on import, so the page does not save the old game over the new one. */
let savingSuspended = false;

function buildSaveFile(pinia: Pinia): SaveFile {
    const stores: Record<string, unknown> = {};
    for (const useStore of SAVED_STORES) {
        const store = useStore(pinia);
        stores[store.$id] = store.$state;
    }
    return { version: SAVE_VERSION, savedAt: Date.now(), stores };
}

/** @returns When the game was saved, null when saving is suspended */
export function saveGame(pinia: Pinia): number | null {
    if (savingSuspended) return null;
    const file = buildSaveFile(pinia);
    localStorage.setItem(SAVE_KEY, JSON.stringify(file));
    return file.savedAt;
}

/** UTF-8 safe base64, so names with accents survive the export. */
function toBase64(text: string): string {
    let binary = '';
    for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
    return btoa(binary);
}

function fromBase64(base64: string): string {
    const binary = atob(base64);
    return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
}

/** The current game as a text code the player can keep or move to another browser. */
export function exportSave(pinia: Pinia): string {
    return toBase64(JSON.stringify(buildSaveFile(pinia)));
}

export type ImportResult = { ok: true } | { ok: false, error: string };

/**
 * Checks an exported code and stores it as the save. The caller then reloads the page.
 * Offline time starts from the import, not from the export, so an old code gives no free progress.
 */
export function importSave(code: string): ImportResult {
    let file: SaveFile;
    try {
        const text = code.trim();
        file = JSON.parse(text.startsWith('{') ? text : fromBase64(text)) as SaveFile;
    } catch {
        return { ok: false, error: "Ce code n'est pas une sauvegarde valide." };
    }
    if (typeof file !== 'object' || file === null || typeof file.stores !== 'object') {
        return { ok: false, error: "Ce code n'est pas une sauvegarde valide." };
    }
    if (file.version !== SAVE_VERSION) {
        return { ok: false, error: `Cette sauvegarde vient d'une autre version du jeu (${file.version}, attendue ${SAVE_VERSION}).` };
    }
    savingSuspended = true;
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...file, savedAt: Date.now() }));
    return { ok: true };
}

export function loadSettings(pinia: Pinia) {
    const settings = useSettingsStore(pinia);
    try {
        const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') as { notation?: string };
        const notation = NOTATIONS.find((option) => option.id === saved.notation);
        if (notation) settings.notation = notation.id;
    } catch {
        // Corrupted settings: keep the defaults.
    }
    settings.$subscribe((_mutation, state) => localStorage.setItem(SETTINGS_KEY, JSON.stringify(state)));
}

/** Renames in saved data, so older saves of the same version still load. */
function migrate(file: SaveFile) {
    const resources = file.stores.resources as Record<string, number> | undefined;
    // "dirt" became "soil", the miner's currency.
    if (resources && 'dirt' in resources) {
        resources.soil = (resources.soil ?? 0) + (resources.dirt ?? 0);
        delete resources.dirt;
    }
}

/**
 * Restores the saved stores.
 * @returns The seconds elapsed since the save, 0 when there is no save
 */
export function loadGame(pinia: Pinia): number {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return 0;
    try {
        const file = JSON.parse(raw) as SaveFile;
        if (file.version !== SAVE_VERSION) return 0;
        migrate(file);
        for (const useStore of SAVED_STORES) {
            // Typed as a generic store: the saved stores have different states.
            const store: StoreGeneric = useStore(pinia);
            const saved = file.stores[store.$id];
            // $patch merges into the default state, so fields added since the save keep their default.
            if (saved) store.$patch(saved);
        }
        backfillPlanted(usePeasantStore(pinia).farm);
        repairSoil(usePeasantStore(pinia).farm.soil);
        repairMine(useMinerStore(pinia).mine);
        return Math.max(0, (Date.now() - file.savedAt) / 1000);
    } catch (error) {
        console.error('Could not load the save, starting a new game.', error);
        return 0;
    }
}

export function startAutosave(pinia: Pinia) {
    setInterval(() => saveGame(pinia), AUTOSAVE_INTERVAL);
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') saveGame(pinia);
    });
    window.addEventListener('pagehide', () => saveGame(pinia));
}
