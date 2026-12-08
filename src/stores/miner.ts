import { defineStore } from "pinia";
import { BASE_MINER_STATS, climbUp, createMine, tryMove, type Mine, type MinerStats, type MoveResult } from "@/core/miner/mine";
import { computeStat, type Modifier } from "@/core/stats";

interface State {
    mine: Mine;
}

export const useMinerStore = defineStore('miner', {
    state: (): State => ({
        mine: createMine(BASE_MINER_STATS.energyMax),
    }),
    getters: {
        modifiers(): Modifier[] {
            return [];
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
        climbUp() {
            climbUp(this.mine);
        },
    },
});
