/** Everything the player holds. The resources store has one field per id. */
export type ResourceId = 'seeds' | 'dirt' | 'stone' | 'ore';

export type Wallet = Record<ResourceId, number>;

/** Names for the interface: singular and plural. */
export const RESOURCE_NAMES: Record<ResourceId, { one: string, many: string }> = {
    seeds: { one: 'graine', many: 'graines' },
    dirt: { one: 'terre', many: 'terre' },
    stone: { one: 'pierre', many: 'pierres' },
    ore: { one: 'minerai', many: 'minerais' },
};

export function resourceName(id: ResourceId, amount: number): string {
    return amount > 1 ? RESOURCE_NAMES[id].many : RESOURCE_NAMES[id].one;
}
