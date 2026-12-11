/** A change to one stat. Perks, milestones, buffs and legacy all produce modifiers. */
export interface Modifier {
    stat: string;
    flat?: number;
    mult?: number;
}

/**
 * The single stat formula: (base + sum of flats) × (1 + sum of mults).
 * @param base The stat value before any modifier
 * @param stat The stat to compute; modifiers of other stats are ignored
 */
export function computeStat(base: number, stat: string, modifiers: readonly Modifier[]): number {
    let flat = 0;
    let mult = 0;
    for (const modifier of modifiers) {
        if (modifier.stat !== stat) continue;
        flat += modifier.flat ?? 0;
        mult += modifier.mult ?? 0;
    }
    return (base + flat) * (1 + mult);
}

export interface StatTotal {
    flat: number;
    mult: number;
}

/** Adds up the modifiers of each stat, whatever their source. */
export function sumModifiers(modifiers: readonly Modifier[]): Record<string, StatTotal> {
    const totals: Record<string, StatTotal> = {};
    for (const modifier of modifiers) {
        const total = (totals[modifier.stat] ??= { flat: 0, mult: 0 });
        total.flat += modifier.flat ?? 0;
        total.mult += modifier.mult ?? 0;
    }
    return totals;
}
