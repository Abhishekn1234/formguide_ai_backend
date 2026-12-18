export type ApplicationTypeCreateInput = {
    name: string;
    slug: string;
    description: string | null;
};

export type ApplicationTypeUpdateInput = {
    name?: string;
    slug?: string;
    description?: string | null;
    isActive?: boolean;
};

export type ChecklistItemInput = {
    label: string;
    description: string | null;
    isRequired: boolean;
    sortOrder: number;
};

export type ChecklistItemUpdateInput = Partial<ChecklistItemInput>;
