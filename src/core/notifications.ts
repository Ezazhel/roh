/** What a pop-up announces; it sets the icon and colour. */
export type NotificationKind = 'achievement' | 'milestone' | 'discovery';

export interface GameNotification {
    id: number;
    kind: NotificationKind;
    title: string;
    text: string;
}

/** Seconds a pop-up stays on screen. */
export const NOTIFICATION_DURATION = 6;
/** Pop-ups shown at once; older ones leave first. */
export const MAX_NOTIFICATIONS = 4;

export interface NotificationQueue {
    items: GameNotification[];
    nextId: number;
}

export function createNotificationQueue(): NotificationQueue {
    return { items: [], nextId: 1 };
}

/** @returns The pop-up added */
export function pushNotification(queue: NotificationQueue, kind: NotificationKind, title: string, text: string): GameNotification {
    const notification = { id: queue.nextId++, kind, title, text };
    queue.items.push(notification);
    if (queue.items.length > MAX_NOTIFICATIONS) queue.items.splice(0, queue.items.length - MAX_NOTIFICATIONS);
    return notification;
}

export function dismissNotification(queue: NotificationQueue, id: number) {
    queue.items = queue.items.filter((item) => item.id !== id);
}
