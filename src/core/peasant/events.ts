import { CROW_REWARD, EVENT_INTERVAL, FARM_EVENTS, RAIN_WATER_PER_SECOND, SUN_MODIFIERS, type FarmEventId } from "@/core/data/events";
import { nextRandom, type Rng } from "@/core/rng";
import type { Modifier } from "@/core/stats";
import type { Soil } from "./watering";

/** The event happening on the farm. Random events only run while the player is there. */
export interface FarmEvent {
    id: FarmEventId;
    /** Seconds left */
    remaining: number;
    /** The crow's cell */
    cell?: number;
}

/** The part of the farm events need; farm.ts passes the farm itself. */
export interface EventFarm {
    grid: readonly (object | null)[];
    soil: Soil[];
    rng: Rng;
    event: FarmEvent | null;
    nextEventIn: number;
}

export function rollNextEventIn(rng: Rng): number {
    const [min, max] = EVENT_INTERVAL;
    return min + nextRandom(rng) * (max - min);
}

/** Starts an event now. A crow needs a planted cell: without one, nothing happens. */
export function startEvent(farm: EventFarm, id: FarmEventId): boolean {
    if (id === 'crow') {
        const planted = farm.grid.flatMap((cell, index) => (cell ? [index] : []));
        if (!planted.length) return false;
        const cell = planted[Math.floor(nextRandom(farm.rng) * planted.length)];
        farm.event = { id, remaining: FARM_EVENTS.crow.duration, cell };
        return true;
    }
    farm.event = { id, remaining: FARM_EVENTS[id].duration };
    return true;
}

function endEvent(farm: EventFarm) {
    farm.event = null;
    farm.nextEventIn = rollNextEventIn(farm.rng);
}

/** Picks a random event; the crow only when something is planted. */
function startRandomEvent(farm: EventFarm) {
    const ids: FarmEventId[] = farm.grid.some(Boolean) ? ['crow', 'sun', 'rain'] : ['sun', 'rain'];
    const id = ids[Math.floor(nextRandom(farm.rng) * ids.length)] ?? 'sun';
    if (!startEvent(farm, id)) farm.nextEventIn = rollNextEventIn(farm.rng);
}

/**
 * Advances the current event, or the countdown to the next one.
 * @param soilWaterMax Rain fills soils up to this, then they are wet
 * @param emptyCell Called when the crow eats the crop of a cell
 */
export function updateEvents(farm: EventFarm, deltaTime: number, soilWaterMax: number, emptyCell: (index: number) => void) {
    const event = farm.event;
    if (!event) {
        farm.nextEventIn -= deltaTime;
        if (farm.nextEventIn <= 0) startRandomEvent(farm);
        return;
    }
    const elapsed = Math.min(deltaTime, event.remaining);
    if (event.id === 'rain') {
        for (const soil of farm.soil) {
            soil.water = Math.min(soil.water + RAIN_WATER_PER_SECOND * elapsed, soilWaterMax);
            if (soil.water >= soilWaterMax) soil.state = 'wet';
        }
    }
    event.remaining -= deltaTime;
    if (event.remaining > 0) return;
    if (event.id === 'crow' && event.cell !== undefined) emptyCell(event.cell);
    endEvent(farm);
}

/** Modifiers of the current event for the whole farm (the sun). */
export function eventModifiers(farm: Pick<EventFarm, 'event'>): Modifier[] {
    return farm.event?.id === 'sun' ? SUN_MODIFIERS : [];
}

export function crowOn(farm: Pick<EventFarm, 'event'>, index: number): boolean {
    return farm.event?.id === 'crow' && farm.event.cell === index;
}

/** Chases the crow from its cell. @returns The seeds earned, 0 when there was no crow there */
export function chaseCrow(farm: EventFarm, wallet: { seeds: number }, index: number): number {
    if (!crowOn(farm, index)) return 0;
    wallet.seeds += CROW_REWARD;
    endEvent(farm);
    return CROW_REWARD;
}
