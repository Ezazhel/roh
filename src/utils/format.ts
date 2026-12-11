/**
 * Number display. Plain below NOTATION_THRESHOLD (12, 12,57, 99 999,99), then the notation
 * the player picked. Values are truncated, never rounded up, so a number never reads as
 * the threshold a button asks for before it is reached.
 *
 * Inspired by Antimatter Dimensions (notation list, Standard suffixes, Letters) and
 * The Modding Tree games (plain, then scientific past a threshold).
 */

export type Notation = 'mixed' | 'standard' | 'scientific' | 'engineering' | 'letters';

export const NOTATIONS: { id: Notation, label: string }[] = [
    { id: 'mixed', label: 'Mixte' },
    { id: 'standard', label: 'Standard' },
    { id: 'scientific', label: 'Scientifique' },
    { id: 'engineering', label: 'Ingénieur' },
    { id: 'letters', label: 'Lettres' },
];

export const DEFAULT_NOTATION: Notation = 'mixed';

/** Below this, numbers are written in full; from it on, the notation applies. */
export const NOTATION_THRESHOLD = 1e5;

/** Mixed notation uses Standard suffixes up to this power of ten, then scientific. */
const MIXED_MAX_POWER = 33;

const UNITS = ['', 'U', 'D', 'T', 'Qa', 'Qt', 'Sx', 'Sp', 'O', 'N'];
const TENS = ['Dc', 'Vg', 'Tg', 'Qd', 'Qi', 'Se', 'St', 'Og', 'Nn'];
/** Suffix of 10^(3 × index): K, M, B, T, Qa… Dc, UDc, DDc… Nn, UNn… NNn, Ce (1e303). */
const STANDARD_SUFFIXES = [
    '', 'K', 'M', 'B', 'T', 'Qa', 'Qt', 'Sx', 'Sp', 'Oc', 'No',
    ...TENS.flatMap((ten) => UNITS.map((unit) => unit + ten)),
    'Ce',
];

const plainFormat = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });
const mantissaFormat = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Truncates to 2 decimals; the epsilon keeps 0.29 (28.999… once multiplied) from reading as 0,28. */
function truncate2(value: number): number {
    return Math.floor(value * 100 + 1e-9) / 100;
}

/**
 * Splits a positive value into mantissa × 10^power, power a multiple of `step`.
 * The mantissa is truncated to 2 decimals and stays below 10^step.
 */
function split(value: number, step: number): { mantissa: number, power: number } {
    let power = Math.floor(Math.log10(value));
    power -= power % step;
    let mantissa = truncate2(value / 10 ** power);
    // log10 can land just under an exact power of ten.
    if (mantissa >= 10 ** step) {
        power += step;
        mantissa = truncate2(value / 10 ** power);
    }
    return { mantissa, power };
}

/** 1 → a, 26 → z, 27 → aa: bijective base 26. */
function letters(index: number): string {
    let text = '';
    while (index > 0) {
        index--;
        text = String.fromCharCode(97 + (index % 26)) + text;
        index = Math.floor(index / 26);
    }
    return text;
}

function scientific(value: number, step: number): string {
    const { mantissa, power } = split(value, step);
    return `${mantissaFormat.format(mantissa)}e${power}`;
}

function standard(value: number): string {
    const { mantissa, power } = split(value, 3);
    const suffix = STANDARD_SUFFIXES[power / 3];
    return suffix === undefined ? scientific(value, 1) : `${mantissaFormat.format(mantissa)} ${suffix}`;
}

function notationFormat(value: number, notation: Notation): string {
    switch (notation) {
        case 'scientific': return scientific(value, 1);
        case 'engineering': return scientific(value, 3);
        case 'letters': {
            const { mantissa, power } = split(value, 3);
            return `${mantissaFormat.format(mantissa)}${letters(power / 3)}`;
        }
        case 'standard': return standard(value);
        case 'mixed':
            return Math.floor(Math.log10(value)) < MIXED_MAX_POWER + 3 ? standard(value) : scientific(value, 1);
    }
}

/**
 * Any amount for display: 12,57, 99 999,99, then per notation 1,23 M, 1,23e6, 1,23b…
 * @example formatAmount(1_234_567, 'standard') // "1,23 M"
 */
export function formatAmount(value: number, notation: Notation = DEFAULT_NOTATION): string {
    if (Number.isNaN(value)) return 'NaN';
    if (!Number.isFinite(value)) return value > 0 ? '∞' : '-∞';
    if (value < 0) return `-${formatAmount(-value, notation)}`;
    if (value < NOTATION_THRESHOLD) return plainFormat.format(truncate2(value));
    return notationFormat(value, notation);
}

const percentFormat = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });

/** 0.091 → "9,1 %" */
export function formatPercent(ratio: number): string {
    return `${percentFormat.format(ratio * 100)} %`;
}
