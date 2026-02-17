import { defineStore } from "pinia";

export const useGameState = defineStore('gameState', {
    state: () => ({
        seeds: 1,
    })
})