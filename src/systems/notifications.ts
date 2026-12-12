import { gameBus } from "@/core/bus";
import { getSeed } from "@/core/data/seeds";
import { useNotificationsStore } from "@/stores/notifications";

/** Turns game events into pop-ups. Start after loading and catch-up, so an absence replays silently. */
export function startNotifications() {
    const notifications = useNotificationsStore();
    gameBus.on('seedDiscovered', ({ seedId }) => {
        const name = getSeed(seedId)?.name ?? seedId;
        notifications.push('discovery', `Graine ${name} découverte !`, 'Le prochain paysan pourra la planter.');
    });
    gameBus.on('milestoneReached', ({ title, description }) => notifications.push('milestone', title, description));
    gameBus.on('achievementUnlocked', ({ name, description }) => notifications.push('achievement', name, description));
}
