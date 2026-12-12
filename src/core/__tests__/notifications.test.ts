import { describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { createNotificationQueue, dismissNotification, MAX_NOTIFICATIONS, pushNotification } from '@/core/notifications';
import { gameBus } from '@/core/bus';
import { startNotifications } from '@/systems/notifications';
import { useNotificationsStore } from '@/stores/notifications';
import { useMinerStore } from '@/stores/miner';
import { useResourcesStore } from '@/stores/resources';

describe('notifications', () => {
    it('keeps the latest few and can be dismissed', () => {
        const queue = createNotificationQueue();
        for (let i = 0; i < MAX_NOTIFICATIONS + 2; i++) pushNotification(queue, 'milestone', `n${i}`, '');
        expect(queue.items.map((item) => item.title)).toEqual(['n2', 'n3', 'n4', 'n5']);
        dismissNotification(queue, queue.items[0]!.id);
        expect(queue.items).toHaveLength(MAX_NOTIFICATIONS - 1);
    });

    it('a discovered seed and a meal milestone each pop up', () => {
        setActivePinia(createPinia());
        startNotifications();
        const notifications = useNotificationsStore();
        gameBus.emit('seedDiscovered', { seedId: 'B' });
        expect(notifications.queue.items.at(-1)).toMatchObject({ kind: 'discovery', title: 'Graine B découverte !' });

        const miner = useMinerStore();
        useResourcesStore().seeds = 1000;
        for (let i = 0; i < 5; i++) {
            for (const slot of miner.diet.stomach) slot.digestionRemaining = 0;
            miner.eat('hearty');
        }
        expect(notifications.queue.items.filter((item) => item.kind === 'milestone')).toHaveLength(1);
    });
});
