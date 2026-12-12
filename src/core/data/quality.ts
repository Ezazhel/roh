/** Item quality, as in Rise of Heroes (World of Warcraft colours). */
export type Quality = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export const QUALITY_COLORS: Record<Quality, string> = {
    common: '#91a0ca',
    uncommon: 'hsl(112, 95%, 45%)',
    rare: 'hsl(214, 65%, 55%)',
    epic: 'hsl(296, 93%, 37%)',
    legendary: 'hsl(16, 88%, 54%)',
};

export const QUALITY_NAMES: Record<Quality, string> = {
    common: 'Commun',
    uncommon: 'Inhabituel',
    rare: 'Rare',
    epic: 'Épique',
    legendary: 'Légendaire',
};
