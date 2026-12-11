import { describe, expect, it } from 'vitest';
import { formatAmount } from '@/utils/format';

// Intl fr-FR groups thousands with a narrow no-break space (U+202F).
const plain = (text: string) => text.replace(/ | /g, ' ');

describe('formatAmount', () => {
    it('writes numbers in full below 1e5, up to 2 decimals, truncated', () => {
        expect(formatAmount(12)).toBe('12');
        expect(formatAmount(12.5)).toBe('12,5');
        expect(formatAmount(12.579)).toBe('12,57');
        expect(formatAmount(99.996)).toBe('99,99');
        expect(formatAmount(0.29)).toBe('0,29');
        expect(plain(formatAmount(99_999.999))).toBe('99 999,99');
    });

    it('switches to the notation at 1e5', () => {
        expect(formatAmount(123_456, 'scientific')).toBe('1,23e5');
        expect(formatAmount(123_456, 'engineering')).toBe('123,45e3');
        expect(formatAmount(123_456, 'standard')).toBe('123,45 K');
        expect(formatAmount(123_456, 'letters')).toBe('123,45a');
        expect(formatAmount(123_456, 'mixed')).toBe('123,45 K');
    });

    it('scales the suffixes and letters', () => {
        expect(formatAmount(1e6, 'standard')).toBe('1,00 M');
        expect(formatAmount(2.5e9, 'standard')).toBe('2,50 B');
        expect(formatAmount(1e33, 'standard')).toBe('1,00 Dc');
        expect(formatAmount(1e36, 'standard')).toBe('1,00 UDc');
        expect(formatAmount(1e303, 'standard')).toBe('1,00 Ce');
        expect(formatAmount(1e306, 'standard')).toBe('1,00e306');
        expect(formatAmount(1e6, 'letters')).toBe('1,00b');
        expect(formatAmount(1e78, 'letters')).toBe('1,00z');
        expect(formatAmount(1e81, 'letters')).toBe('1,00aa');
    });

    it('mixed: suffixes up to Dc, then scientific', () => {
        expect(formatAmount(5e34, 'mixed')).toBe('50,00 Dc');
        expect(formatAmount(5e36, 'mixed')).toBe('5,00e36');
    });

    it('never rounds up past a value', () => {
        expect(formatAmount(999_999.999, 'standard')).toBe('999,99 K');
        expect(formatAmount(9.999e5, 'scientific')).toBe('9,99e5');
        expect(formatAmount(1e9, 'scientific')).toBe('1,00e9');
    });

    it('handles signs and non-finite values', () => {
        expect(formatAmount(-1.5)).toBe('-1,5');
        expect(formatAmount(-2e6, 'standard')).toBe('-2,00 M');
        expect(formatAmount(Infinity)).toBe('∞');
        expect(formatAmount(NaN)).toBe('NaN');
    });
});
