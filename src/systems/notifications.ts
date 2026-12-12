import { gameBus } from "@/core/bus";
import { blockName } from "@/core/miner/lapidex";
import { getSeed } from "@/core/data/seeds";
import { watch } from "vue";
import { useNotificationsStore } from "@/stores/notifications";
import { useDynastyStore } from "@/stores/dynasty";
import { handOverGoal } from "@/core/generation";
import { resourceName } from "@/core/data/resources";

/** Turns game events into pop-ups. Start after loading and catch-up, so an absence replays silently. */
export function startNotifications() {
    const notifications = useNotificationsStore();
    gameBus.on('seedDiscovered', ({ seedId }) => {
        const name = getSeed(seedId)?.name ?? seedId;
        notifications.push('discovery', `Graine ${name} découverte !`, 'Le prochain paysan pourra la planter.');
    });
    gameBus.on('lapidexEntry', ({ block }) =>
        notifications.push('discovery', `Lapidex : ${blockName(block)}`, 'Entrée complète : ses butins sont notés dans le Lapidex.'));
    gameBus.on('milestoneReached', ({ title, description }) => notifications.push('milestone', title, description));
    // The active job's goal is reached: it can hand over.
    const dynasty = useDynastyStore();
    watch(() => dynasty.canAdvance, (can) => {
        const goal = handOverGoal(dynasty.dynasty);
        if (can && goal) notifications.push('milestone', 'Objectif atteint !', `${goal.amount} ${resourceName(goal.resource, goal.amount)} : tu peux passer la main.`);
    });
    gameBus.on('achievementUnlocked', ({ name, description }) => notifications.push('achievement', name, description));
}
