import { describe, expect, it } from 'vitest';
import { formatAmount } from '@/utils/format';

describe('formatAmount', () => {
    it('shows up to 2 decimals, truncated', () => {
        expect(formatAmount(12)).toBe('12');
        expect(formatAmount(12.5)).toBe('12,5');
        expect(formatAmount(12.579)).toBe('12,57');
        expect(formatAmount(99.996)).toBe('99,99');
        expect(formatAmount(0.29)).toBe('0,29');
    });
});
