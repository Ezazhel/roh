import { getSeed } from "@/core/data/seeds";
import { ORDER_AMOUNTS, ORDER_REWARD_FACTOR } from "@/core/data/orders";
import { randomInt } from "@/core/random";
import { nextRandom } from "@/core/rng";
import type { OrderGenerator } from "@/core/orders";

/** Farm orders: harvest N crops of a random unlocked seed, for 1,5 × their base yield in seeds. */
export function farmOrders(unlocked: readonly string[]): OrderGenerator {
    return (rng) => {
        const seeds = unlocked.filter((id) => ORDER_AMOUNTS[id] && getSeed(id));
        const seedId = seeds[Math.floor(nextRandom(rng) * seeds.length)] ?? 'A';
        const [min, max] = ORDER_AMOUNTS[seedId] ?? [5, 15];
        const amount = randomInt(min, max, rng);
        const reward = Math.ceil(amount * (getSeed(seedId)?.harvestYield ?? 1) * ORDER_REWARD_FACTOR);
        return { target: { kind: 'harvest', seedId }, amount, reward: { resource: 'seeds', amount: reward } };
    };
}
