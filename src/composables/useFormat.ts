import { useSettingsStore } from "@/stores/settings";
import { formatAmount } from "@/utils/format";

/** formatAmount with the player's notation; re-renders when the notation changes. */
export function useFormat() {
    const settings = useSettingsStore();
    return (value: number) => formatAmount(value, settings.notation);
}
