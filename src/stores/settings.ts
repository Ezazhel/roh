import { defineStore } from "pinia";
import { DEFAULT_NOTATION, type Notation } from "@/utils/format";

/** Player preferences. Kept apart from the game save: importing a save does not change them. */
export const useSettingsStore = defineStore('settings', {
    state: () => ({
        notation: DEFAULT_NOTATION as Notation,
        /** Show the expedition recap when the miner comes out */
        showExpeditionRecap: true,
    }),
});
