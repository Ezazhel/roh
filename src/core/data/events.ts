import type { Modifier } from "@/core/stats";

export type FarmEventId = 'crow' | 'sun' | 'rain';

/** Seconds between two events, rolled in this range. */
export const EVENT_INTERVAL: readonly [number, number] = [60, 120];

export interface FarmEventDef {
    id: FarmEventId;
    name: string;
    icon: string;
    /** Seconds the event lasts */
    duration: number;
    /** What the banner says while it lasts */
    description: string;
}

export const FARM_EVENTS: Record<FarmEventId, FarmEventDef> = {
    crow: { id: 'crow', name: 'Corbeau', icon: '🐦‍⬛', duration: 6, description: 'Clique sur sa case pour le chasser avant qu\'il mange la récolte' },
    sun: { id: 'sun', name: 'Grand soleil', icon: '☀️', duration: 20, description: 'La pousse est plus rapide' },
    rain: { id: 'rain', name: 'Pluie', icon: '🌧️', duration: 15, description: 'La terre se mouille toute seule' },
};

/** Seeds for chasing the crow away. */
export const CROW_REWARD = 1;
/** Sun: applies to the whole farm while it shines. */
export const SUN_MODIFIERS: Modifier[] = [{ stat: 'growthTime', mult: -0.25 }];
/** Rain: water added to every soil per second; a dry soil (2) turns wet in about 7 s. */
export const RAIN_WATER_PER_SECOND = 0.3;
