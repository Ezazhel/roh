import type { Seed } from "@/core/data/seed";
import { createGrid, toIndex } from "@/utils/grid";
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


export const usePeasant = defineStore('peasant', {
    state: (): State => ({ 
            selectedPlantable:null,
            gridSize: 3,
            grid: createGrid(3),
    }),
    actions: {
        selectPlantable(seed: Seed): void {
            this.selectedPlantable = seed;
        },
        harvest(row: number, column: number): void {
            const index = toIndex(this.gridSize, row, column);
            this.grid[index] = null;
        },
        plant(index: number): void {
            if(!this.selectedPlantable) return;
            this.grid[index] = { seedId: this.selectedPlantable.id, progress: 0, grown: false };
        }
    }
})