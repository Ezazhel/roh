import { getUpgrade, UPGRADES, type UpgradeDef, type UpgradeRequirement } from "@/core/data/upgrades";
import type { EquipmentId } from "@/core/bus";
import type { Modifier } from "@/core/stats";
import type { ResourceId, Wallet } from "@/core/data/resources";

/** Upgrade levels, by upgrade id. */
export type UpgradeLevels = Record<string, number>;

/** Levels above the maximum (saves made before a cap was added) count as the maximum. */
export function upgradeLevel(levels: UpgradeLevels, id: string): number {
    return Math.min(levels[id] ?? 0, getUpgrade(id)?.maxLevel ?? Infinity);
}

export function isMaxed(upgrade: UpgradeDef, level: number): boolean {
    return upgrade.maxLevel !== undefined && level >= upgrade.maxLevel;
}

/** @returns The cost of the next level, null when the upgrade is maxed */
export function nextCost(levels: UpgradeLevels, id: string): number | null {
    const upgrade = getUpgrade(id);
    if (!upgrade) return null;
    const level = upgradeLevel(levels, id);
    return isMaxed(upgrade, level) ? null : upgrade.cost(level);
}

/** What the level after `level` is paid with. */
export function upgradeCurrency(upgrade: UpgradeDef, level: number): ResourceId {
    return typeof upgrade.currency === 'function' ? upgrade.currency(level) : upgrade.currency;
}

/** Pays the next level in the upgrade's currency. */
export function buyUpgrade(levels: UpgradeLevels, wallet: Partial<Wallet>, id: string): boolean {
    const upgrade = getUpgrade(id);
    const cost = nextCost(levels, id);
    if (!upgrade || cost === null) return false;
    const currency = upgradeCurrency(upgrade, upgradeLevel(levels, id));
    if ((wallet[currency] ?? 0) < cost) return false;
    wallet[currency] = (wallet[currency] ?? 0) - cost;
    levels[id] = upgradeLevel(levels, id) + 1;
    return true;
}

/** What requirements are checked against. */
export interface RequirementContext {
    levels: UpgradeLevels;
    equipment: readonly EquipmentId[];
}

function isMet(requirement: UpgradeRequirement, context: RequirementContext): boolean {
    if ('equipment' in requirement) return context.equipment.includes(requirement.equipment);
    return upgradeLevel(context.levels, requirement.upgrade) >= requirement.level;
}

export function requirementsMet(upgrade: UpgradeDef, context: RequirementContext): boolean {
    return (upgrade.requires ?? []).every((requirement) => isMet(requirement, context));
}

/** Shown in the upgrade list: no requirement, or revealed once. */
export function isRevealed(upgrade: UpgradeDef, revealed: readonly string[]): boolean {
    return !upgrade.requires?.length || revealed.includes(upgrade.id);
}

/**
 * Reveals every hidden upgrade whose requirements are now met.
 * @returns The ids revealed by this call
 */
export function revealUpgrades(context: RequirementContext, revealed: string[]): string[] {
    const newly = UPGRADES.filter((upgrade) => !isRevealed(upgrade, revealed) && requirementsMet(upgrade, context)).map((upgrade) => upgrade.id);
    revealed.push(...newly);
    return newly;
}

export function upgradeModifiers(levels: UpgradeLevels): Modifier[] {
    return UPGRADES.flatMap((upgrade) => {
        const level = upgradeLevel(levels, upgrade.id);
        return level > 0 ? upgrade.modifiers(level) : [];
    });
}
