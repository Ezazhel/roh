import type { Directive } from "vue";
import { createRepeater, type RepeaterOptions } from "@/utils/repeater";

export interface RepeatBinding extends RepeaterOptions {
    action: () => void;
}

type RepeatElement = HTMLElement & { _repeat?: { binding: RepeatBinding, cleanup: () => void } };

/**
 * Holding the element (mouse or long-press on touch) repeats its action. A plain click is
 * still handled by the element's own @click, and stays faster than holding.
 * @example <button @click="fill" v-repeat="{ action: fill }">Remplir</button>
 */
export const vRepeat: Directive<RepeatElement, RepeatBinding> = {
    mounted(element, { value }) {
        const state = { binding: value, cleanup: () => {} };
        const repeater = createRepeater(() => {
            if (element.hasAttribute('disabled')) return;
            state.binding.action();
        }, value);
        const onDown = () => repeater.start();
        const onUp = () => repeater.stop();
        // A long-press on touch would open the context menu instead of repeating.
        const onContextMenu = (event: Event) => event.preventDefault();

        element.addEventListener('pointerdown', onDown);
        element.addEventListener('pointerleave', onUp);
        element.addEventListener('contextmenu', onContextMenu);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
        state.cleanup = () => {
            repeater.stop();
            element.removeEventListener('pointerdown', onDown);
            element.removeEventListener('pointerleave', onUp);
            element.removeEventListener('contextmenu', onContextMenu);
            window.removeEventListener('pointerup', onUp);
            window.removeEventListener('pointercancel', onUp);
        };
        element._repeat = state;
    },
    updated(element, { value }) {
        if (element._repeat) element._repeat.binding = value;
    },
    beforeUnmount(element) {
        element._repeat?.cleanup();
    },
};
