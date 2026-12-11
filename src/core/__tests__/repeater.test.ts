import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRepeater } from '@/utils/repeater';

describe('repeater', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('repeats after a delay, then every interval, until stopped', () => {
        const action = vi.fn();
        const repeater = createRepeater(action, { delay: 400, interval: 250 });
        repeater.start();
        vi.advanceTimersByTime(399);
        expect(action).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1);
        expect(action).toHaveBeenCalledTimes(1);
        vi.advanceTimersByTime(500);
        expect(action).toHaveBeenCalledTimes(3);
        repeater.stop();
        vi.advanceTimersByTime(1000);
        expect(action).toHaveBeenCalledTimes(3);
    });

    it('starting twice does not double the rate', () => {
        const action = vi.fn();
        const repeater = createRepeater(action, { delay: 0, interval: 100 });
        repeater.start();
        repeater.start();
        vi.advanceTimersByTime(300);
        expect(action).toHaveBeenCalledTimes(4); // at 0, 100, 200, 300
        repeater.stop();
    });
});
