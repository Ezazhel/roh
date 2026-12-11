const amountFormat = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });

/**
 * A resource amount with up to 2 decimals: 12, 12,5, 12,57.
 * Truncated, not rounded, so 99,996 seeds never read as the 100 a button asks for.
 */
export function formatAmount(value: number): string {
    // The epsilon keeps 0.29 (28.999… once multiplied) from reading as 0,28.
    return amountFormat.format(Math.floor(value * 100 + 1e-9) / 100);
}

const percentFormat = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });

/** 0.091 → "9,1 %" */
export function formatPercent(ratio: number): string {
    return `${percentFormat.format(ratio * 100)} %`;
}
