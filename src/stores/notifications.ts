import { defineStore } from "pinia";
import { createNotificationQueue, dismissNotification, pushNotification, type NotificationKind } from "@/core/notifications";

/** Pop-ups on screen. Not saved: they only matter while they are shown. */
export const useNotificationsStore = defineStore('notifications', {
    state: () => ({ queue: createNotificationQueue() }),
    actions: {
        push(kind: NotificationKind, title: string, text: string) {
            return pushNotification(this.queue, kind, title, text);
        },
        dismiss(id: number) {
            dismissNotification(this.queue, id);
        },
    },
});
