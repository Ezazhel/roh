import { defineStore } from "pinia";
import type { Quality } from "@/core/data/quality";

/** What the detail panel shows: an item's name, kind, two-column stats and lines. */
export interface ItemDetail {
    name: string;
    quality: Quality;
    /** "Pioche", "Arrosoir"… */
    kind: string;
    /** Pairs shown left and right, like "1 dégât" / "2 s par coup" */
    stats: [string, string][];
    lines?: string[];
    /** Flavour text, in italics */
    description?: string;
}

/** The item under the pointer (or focused), shown in the bottom left corner. Not saved. */
export const useItemDetailStore = defineStore('itemDetail', {
    state: () => ({ shown: null as ItemDetail | null }),
    actions: {
        show(detail: ItemDetail) {
            this.shown = detail;
        },
        hide() {
            this.shown = null;
        },
    },
});
