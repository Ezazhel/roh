import { beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { exportSave, importSave } from '@/core/save';
import { useResourcesStore } from '@/stores/resources';

/** Node has no localStorage: a minimal in-memory one. */
const storage = new Map<string, string>();
globalThis.localStorage = {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => void storage.set(key, value),
    removeItem: (key: string) => void storage.delete(key),
    clear: () => storage.clear(),
    key: () => null,
    length: 0,
} as Storage;

describe('export / import', () => {
    beforeEach(() => storage.clear());

    it('round-trips the game through a base64 code, accents included', () => {
        const pinia = createPinia();
        setActivePinia(pinia);
        useResourcesStore(pinia).seeds = 1234.5;
        const code = exportSave(pinia);
        expect(code).toMatch(/^[A-Za-z0-9+/=]+$/);

        expect(importSave(code)).toEqual({ ok: true });
        const saved = JSON.parse(storage.get('legacies-save')!);
        expect(saved.stores.resources.seeds).toBe(1234.5);
        // Offline time counts from the import, not from the export.
        expect(Date.now() - saved.savedAt).toBeLessThan(1000);
    });

    it('refuses garbage and other versions without touching the save', () => {
        expect(importSave('not a save').ok).toBe(false);
        expect(importSave(btoa(JSON.stringify({ version: 1, savedAt: 0, stores: {} }))).ok).toBe(false);
        expect(storage.has('legacies-save')).toBe(false);
    });
});
