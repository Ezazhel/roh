export interface Seed {
    id: string;
    name:string;
    icon: string;
    growthSpeed: number;
    growthTime: number; // in seconds
    cost: number; //cost in seeds
    harvestYield:number;
    levelUp: (level: number) => number;
}
export const PLANTABLE: Seed[] = [
    {   
        id: 'wheat',
        name: 'Wheat',
        icon: '🌾',
        growthSpeed: 1,
        growthTime: 10,
        cost: 1,
        harvestYield: 1,
        levelUp: (level: number) => level * 5,
    },
]