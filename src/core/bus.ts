import type { HarvestResult } from "./peasant/farm";
import type { BrokenBlock, Hit } from "./miner/mine";
import type { BlockId } from "./data/blocks";

export type EquipmentId = 'wateringCan';

/** Events the game emits; systems listen to react (unlocks, achievements later…). */
export interface GameEvents {
    upgradeBought: { id: string, level: number };
    equipmentObtained: { id: EquipmentId };
    cropHarvested: HarvestResult;
    blockMined: BrokenBlock;
    pickaxeHit: Hit;
    /** The miner stopped: not enough energy for the next hit */
    minerTired: Record<string, never>;
    seedDiscovered: { seedId: string };
    /** A block broken enough times completes its Lapidex entry */
    lapidexEntry: { block: BlockId };
    /** A bonus threshold reached: a meal milestone, a seed mastery milestone… */
    milestoneReached: { title: string, description: string };
    /** None defined yet: the notification system is ready for them. */
    achievementUnlocked: { id: string, name: string, description: string };
}

type Handler<T> = (payload: T) => void;

/** A minimal typed event bus. No Vue: core and systems can use it alike. */
export function createBus<Events extends object>() {
    const handlers = new Map<keyof Events, Set<Handler<never>>>();
    return {
        /** @returns A function that removes the handler */
        on<K extends keyof Events>(type: K, handler: Handler<Events[K]>): () => void {
            const set = handlers.get(type) ?? new Set();
            handlers.set(type, set);
            set.add(handler as Handler<never>);
            return () => set.delete(handler as Handler<never>);
        },
        emit<K extends keyof Events>(type: K, payload: Events[K]) {
            for (const handler of handlers.get(type) ?? []) (handler as Handler<Events[K]>)(payload);
        },
    };
}

export type Bus<Events extends object> = ReturnType<typeof createBus<Events>>;

/** The game's bus. */
export const gameBus = createBus<GameEvents>();
