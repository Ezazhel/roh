export interface GameSystem {
    id: string;
    /** @param deltaTime Elapsed time in seconds. Can be STEP or a larger catch-up step. */
    update: (deltaTime: number) => void;
}
