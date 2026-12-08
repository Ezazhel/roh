import { PLANTABLE } from "@/core/data/seed";
import { createGrid, toIndex, toRowCol } from "@/utils/grid";
import { defineStore } from "pinia";
import { useSeedProgressStore } from "./seedProgress";
import { useGameState } from "./gameState";

interface Cell {
    seedId?: string,
    progress: number,
    grown: boolean
}

interface State {
    gridSize:number,
    selectedSeedId: string | null,
    grid: (Cell | null)[],
}


export const usePeasantStore = defineStore('peasant', {
    state: (): State => ({ 
            selectedSeedId: null,
            gridSize: 3,
            grid: createGrid(3),
    }),
    actions: {
        selectSeed(seedId: string): void {
            this.selectedSeedId = this.selectedSeedId === seedId ? null : seedId;
        },
        harvest(row: number, column: number): void {
            const index = toIndex(this.gridSize, row, column);
            const cell = this.grid[index];
            const gameState = useGameState();
            const seedProgress = useSeedProgressStore();
            
            const seed = PLANTABLE.find((seed) => seed.id === cell?.seedId);
            if(!seed) return;
            gameState.seeds += seed.harvestYield * seedProgress.yieldMultiplier(seed.id);
            seedProgress.incrementProgress(seed.id);
            this.grid[index] = null;
        },
        plant(index: number): void {
            const gameState = useGameState();
            const seed = PLANTABLE.find((seed) => seed.id === this.selectedSeedId);
            if(!seed) return;
            if(gameState.seeds < seed.cost) return; // can't plant if you don't have enough seeds
            const cell = this.grid[index];
            if(cell && !cell?.grown) return; // can't plant on a cell that is not grown
            else if(cell?.grown) { //harvest the cell if it is grown
                const [row, column] = toRowCol(this.gridSize, index);
                this.harvest(row, column);   
            }
            this.grid[index] = { seedId: seed.id, progress: 0, grown: false };
            gameState.seeds -= seed.cost;
        }
    }
})