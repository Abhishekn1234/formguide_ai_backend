export interface DocumentCategoryCreateInput {
    name: string;
    slug: string;
    description: string | null;
}

export interface DocumentCategoryUpdateInput {
    name?: string;
    slug?: string;
    description?: string | null;
    isActive?: boolean;
}

export interface DocumentRequirementCreateInput {
    documentCategoryId: number;
    title: string;
    instructions: string | null;
    isRequired: boolean;
    acceptedMimeTypes: string[];
    maxFileSizeMb: number;
    sortOrder: number;
}

export type DocumentRequirementUpdateInput = Partial<DocumentRequirementCreateInput>;
