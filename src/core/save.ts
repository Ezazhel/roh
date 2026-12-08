import type { Pinia, StoreGeneric } from "pinia";
import { backfillPlanted } from "@/core/peasant/farm";
import { useDynastyStore } from "@/stores/dynasty";
import { useMinerStore } from "@/stores/miner";
import { usePeasantStore } from "@/stores/peasant";
import { useResourcesStore } from "@/stores/resources";

const SAVE_KEY = 'legacies-save';
const SAVE_VERSION = 3;
const AUTOSAVE_INTERVAL = 10_000;

/** Stores that are saved. Their state must stay JSON friendly: no Map, Set, class or function. */
const SAVED_STORES = [useResourcesStore, usePeasantStore, useDynastyStore, useMinerStore];

interface SaveFile {
    version: number,
    savedAt: number,
    stores: Record<string, unknown>,
}

export function saveGame(pinia: Pinia) {
    const stores: Record<string, unknown> = {};
    for (const useStore of SAVED_STORES) {
        const store = useStore(pinia);
        stores[store.$id] = store.$state;
    }
    const file: SaveFile = { version: SAVE_VERSION, savedAt: Date.now(), stores };
    localStorage.setItem(SAVE_KEY, JSON.stringify(file));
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
        for (const useStore of SAVED_STORES) {
            // Typed as a generic store: the saved stores have different states.
            const store: StoreGeneric = useStore(pinia);
            const saved = file.stores[store.$id];
            // $patch merges into the default state, so fields added since the save keep their default.
            if (saved) store.$patch(saved);
        }
        backfillPlanted(usePeasantStore(pinia).farm);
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
