import { PLANTABLE, type Seed } from "@/core/data/seed";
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
    selectedPlantable:Seed | null,
    grid: (Cell | null)[],
}


export const usePeasantStore = defineStore('peasant', {
    state: (): State => ({ 
            selectedPlantable:null,
            gridSize: 3,
            grid: createGrid(3),
    }),
    actions: {
        selectPlantable(seed: Seed): void {
            if(this.selectedPlantable?.id === seed.id) {
                this.selectedPlantable = null;
                return;
            };
            this.selectedPlantable = seed;
        },
        harvest(row: number, column: number): void {
            const index = toIndex(this.gridSize, row, column);
            const cell = this.grid[index];
            const gameState = useGameState();
            const seedProgress = useSeedProgressStore();
            
            const seed = PLANTABLE.find((seed) => seed.id === cell?.seedId);
            if(!seed) return;
            gameState.seeds += (seed.harvestYield * (1.2 * seedProgress.getSeedLevel(seed.id)));
            seedProgress.incrementProgress(seed.id);
            this.grid[index] = null;
        },
        plant(index: number): void {
            const gameState = useGameState();
            if(!this.selectedPlantable) return;
            if(gameState.seeds < this.selectedPlantable.cost) return; // can't plant if you don't have enough seeds
            const cell = this.grid[index];
            if(cell && !cell?.grown) return; // can't plant on a cell that is not grown
            else if(cell?.grown) { //harvest the cell if it is grown
                const [row, column] = toRowCol(this.gridSize, index);
                this.harvest(row, column);   
            }
            this.grid[index] = { seedId: this.selectedPlantable.id, progress: 0, grown: false };
            gameState.seeds -= this.selectedPlantable.cost;
        }
    }
})