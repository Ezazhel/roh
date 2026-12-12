import { defineStore } from "pinia";
import { BASE_MINER_STATS, createMine, exitMine, rideElevator, tryMove, type ExpeditionRecap, type Mine, type MinerStat, type MinerStats, type MoveResult } from "@/core/miner/mine";
import { getPickaxe, type PickaxeDef } from "@/core/data/pickaxes";
import { createDiet, dietModifiers, eat, getMeal, milestonesReached, type Diet } from "@/core/miner/food";
import { gameBus } from "@/core/bus";
import { claimOrder, rerollOrder, type OrderBoard } from "@/core/orders";
import { minerQuests } from "@/core/miner/quests";
import { createRng } from "@/core/rng";
import { buyUpgrade, upgradeLevel, upgradeModifiers, type UpgradeLevels } from "@/core/upgrades";
import { ELEVATOR_STOPS } from "@/core/data/upgrades";
import type { Lapidex } from "@/core/miner/lapidex";
import { computeStat, type Modifier } from "@/core/stats";
import { useResourcesStore } from "./resources";
import { useDynastyStore } from "./dynasty";
import { useSettingsStore } from "./settings";

interface State {
    mine: Mine;
    /** The pickaxe in hand; the blacksmith will forge better tiers. */
    pickaxe: { tier: number };
    upgrades: UpgradeLevels;
    /** Miner upgrades shown once their requirements were met (none have requirements yet) */
    revealedUpgrades: string[];
    /** Village quests for the miner */
    quests: OrderBoard;
    /** The last expedition, shown instead of the mine until the player closes it */
    recap: ExpeditionRecap | null;
    /** Blocks broken at least once, for the Lapidex */
    lapidex: Lapidex;
    /** Elevator stop chosen for the next descent: 0 is the surface, n is ELEVATOR_STOPS[n - 1] */
    startStop: number;
    /** Meal counters last for the whole dynasty. */
    diet: Diet;
}

export const useMinerStore = defineStore('miner', {
    state: (): State => ({
        mine: createMine(BASE_MINER_STATS.energyMax),
        diet: createDiet(),
        pickaxe: { tier: 0 },
        upgrades: {},
        revealedUpgrades: [],
        quests: { rng: createRng(), orders: [], nextOrderId: 1, orderRerollIn: 0 },
        recap: null,
        startStop: 0,
        lapidex: {},
    }),
    getters: {
        modifiers(): Modifier[] {
            return [...dietModifiers(this.diet), ...upgradeModifiers(this.upgrades)];
        },
        /** Elevator stops the well reaches. */
        elevatorStops(): number[] {
            return ELEVATOR_STOPS.slice(0, upgradeLevel(this.upgrades, 'well'));
        },
        /** Depth of the chosen stop, 0 for the surface. */
        startDepth(): number {
            return this.elevatorStops[Math.min(this.startStop, this.elevatorStops.length) - 1] ?? 0;
        },
        pickaxeDef(): PickaxeDef {
            return getPickaxe(this.pickaxe.tier);
        },
        stats(): MinerStats {
            const mods = this.modifiers;
            const stat = (id: MinerStat) => computeStat(BASE_MINER_STATS[id], id, mods);
            return {
                energyMax: stat('energyMax'),
                energyRegen: stat('energyRegen'),
                hitEnergy: stat('hitEnergy'),
                luckyHitChance: Math.min(stat('luckyHitChance'), 1),
                doubleLootChance: Math.min(stat('doubleLootChance'), 1),
                lightRadius: stat('lightRadius'),
                damage: this.pickaxeDef.damage,
                hitTime: this.pickaxeDef.hitTime,
            };
        },
    },
    actions: {
        move(dx: number, dy: number): MoveResult {
            if (useDynastyStore().activeJob !== 'miner') return 'blocked'; // a resting mine
            // Going down from the surface with a stop chosen: the elevator.
            if (dy > 0 && this.startDepth > 0 && rideElevator(this.mine, this.startDepth)) return 'moved';
            return tryMove(this.mine, dx, dy, this.stats.hitEnergy);
        },
        claimQuest(id: number) {
            return claimOrder(this.quests, useResourcesStore(), id, minerQuests);
        },
        rerollQuest(id: number) {
            return rerollOrder(this.quests, id, minerQuests);
        },
        buyUpgrade(upgradeId: string) {
            if (!buyUpgrade(this.upgrades, useResourcesStore(), upgradeId)) return;
            gameBus.emit('upgradeBought', { id: upgradeId, level: upgradeLevel(this.upgrades, upgradeId) });
        },
        eat(mealId: string) {
            const meal = getMeal(mealId);
            const before = meal ? milestonesReached(this.diet, meal) : 0;
            const eaten = eat(this.diet, useResourcesStore(), mealId);
            if (eaten && meal && milestonesReached(this.diet, meal) > before) {
                gameBus.emit('milestoneReached', { title: `${meal.name} ×${(this.diet.eaten[mealId] ?? 0)}`, description: `${meal.milestoneDescription} jusqu'à la fin de la dynastie` });
            }
            return eaten;
        },
        exitMine() {
            const recap = exitMine(this.mine);
            this.recap = useSettingsStore().showExpeditionRecap ? recap : null;
        },
        /** Picks the elevator stop for the next descent (arrows beside the mine). */
        chooseStop(delta: number) {
            this.startStop = Math.min(Math.max(this.startStop + delta, 0), this.elevatorStops.length);
        },
        closeRecap() {
            this.recap = null;
        },
    },
});
