import type { Seed } from "@/core/data/seed";
import { createGrid, toIndex, toRowCol } from "@/utils/grid";
import { defineStore } from "pinia";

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
            this.grid[index] = null;
        },
        plant(index: number): void {
            if(!this.selectedPlantable) return;
            if(this.grid[index]?.grown) {
                const [row, column] = toRowCol(this.gridSize, index);
                this.harvest(row, column);
            };
            this.grid[index] = { seedId: this.selectedPlantable.id, progress: 0, grown: false };
        }
    }
})