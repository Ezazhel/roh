export interface SidebarTab<Id extends string = string> {
    id: Id;
    label: string;
    icon?: string;
}
