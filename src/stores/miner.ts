import { defineStore } from "pinia";
import { BASE_MINER_STATS, createMine, exitMine, tryMove, type Mine, type MinerStats, type MoveResult } from "@/core/miner/mine";
import { createDiet, dietModifiers, eat, getMeal, milestonesReached, type Diet } from "@/core/miner/food";
import { gameBus } from "@/core/bus";
import { computeStat, type Modifier } from "@/core/stats";
import { useResourcesStore } from "./resources";

interface State {
    mine: Mine;
    /** Meal counters last for the whole dynasty. */
    diet: Diet;
}

export const useMinerStore = defineStore('miner', {
    state: (): State => ({
        mine: createMine(BASE_MINER_STATS.energyMax),
        diet: createDiet(),
    }),
    getters: {
        modifiers(): Modifier[] {
            return dietModifiers(this.diet);
        },
        stats(): MinerStats {
            const mods = this.modifiers;
            return {
                energyMax: computeStat(BASE_MINER_STATS.energyMax, 'energyMax', mods),
                energyRegen: computeStat(BASE_MINER_STATS.energyRegen, 'energyRegen', mods),
                miningSpeed: computeStat(BASE_MINER_STATS.miningSpeed, 'miningSpeed', mods),
            };
        },
    },
    actions: {
        move(dx: number, dy: number): MoveResult {
            return tryMove(this.mine, dx, dy);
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
            exitMine(this.mine);
        },
    },
});
