import { MINER_QUESTS } from "@/core/data/orders";
import { randomInt, weightedPick } from "@/core/random";
import type { OrderGenerator } from "@/core/orders";

/** Miner quests: one template from the weighted list, an amount in its range. */
export const minerQuests: OrderGenerator = (rng) => {
    const template = weightedPick(MINER_QUESTS, rng) ?? MINER_QUESTS[0]!;
    const amount = randomInt(template.amount[0], template.amount[1], rng);
    return { target: template.target, amount, reward: template.reward(amount) };
};
