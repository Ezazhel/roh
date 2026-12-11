import type { Directive } from "vue";
import { createRepeater, type RepeaterOptions } from "@/utils/repeater";

export interface RepeatBinding extends RepeaterOptions {
    action: () => void;
    /** Also repeat while a mouse hovers the element, not only while it is pressed */
    hover?: boolean;
}

type RepeatElement = HTMLElement & { _repeat?: { binding: RepeatBinding, cleanup: () => void } };

/**
 * Holding the element (mouse or long-press on touch) repeats its action; with `hover`,
 * hovering it with a mouse does too. A plain click is still handled by the element's own
 * @click, and stays faster than holding.
 * @example <button @click="fill" v-repeat="{ action: fill, hover: true }">Remplir</button>
 */
export const vRepeat: Directive<RepeatElement, RepeatBinding> = {
    mounted(element, { value }) {
        const state = { binding: value, cleanup: () => {} };
        const repeater = createRepeater(() => {
            if (element.hasAttribute('disabled')) return;
            state.binding.action();
        }, value);
        let pressed = false;
        let hovered = false;
        const update = () => (pressed || hovered ? repeater.start() : repeater.stop());

        const onDown = () => { pressed = true; update(); };
        const onUp = () => { pressed = false; update(); };
        const onEnter = (event: PointerEvent) => {
            if (!state.binding.hover || event.pointerType !== 'mouse') return;
            hovered = true;
            update();
        };
        const onLeave = () => { pressed = hovered = false; update(); };
        // A long-press on touch would open the context menu instead of repeating.
        const onContextMenu = (event: Event) => event.preventDefault();

        element.addEventListener('pointerdown', onDown);
        element.addEventListener('pointerenter', onEnter);
        element.addEventListener('pointerleave', onLeave);
        element.addEventListener('contextmenu', onContextMenu);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
        state.cleanup = () => {
            repeater.stop();
            element.removeEventListener('pointerdown', onDown);
            element.removeEventListener('pointerenter', onEnter);
            element.removeEventListener('pointerleave', onLeave);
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
