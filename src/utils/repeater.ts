export interface RepeaterOptions {
    /** Milliseconds between two repeats. Slower than fast clicking on purpose: clicks stay the quickest. */
    interval?: number;
    /** Milliseconds before the first repeat */
    delay?: number;
}

export const DEFAULT_REPEAT_INTERVAL = 250;
export const DEFAULT_REPEAT_DELAY = 400;

/**
 * Calls `action` again and again while started: after `delay`, then every `interval`.
 * Starting an already started repeater does nothing, so hover and press can overlap.
 */
export function createRepeater(action: () => void, options: RepeaterOptions = {}) {
    const interval = options.interval ?? DEFAULT_REPEAT_INTERVAL;
    const delay = options.delay ?? DEFAULT_REPEAT_DELAY;
    let delayTimer: ReturnType<typeof setTimeout> | undefined;
    let repeatTimer: ReturnType<typeof setInterval> | undefined;
    return {
        get running() {
            return delayTimer !== undefined || repeatTimer !== undefined;
        },
        start() {
            if (this.running) return;
            delayTimer = setTimeout(() => {
                delayTimer = undefined;
                action();
                repeatTimer = setInterval(action, interval);
            }, delay);
        },
        stop() {
            clearTimeout(delayTimer);
            clearInterval(repeatTimer);
            delayTimer = repeatTimer = undefined;
        },
    };
}
