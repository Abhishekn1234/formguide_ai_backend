import type {
    ApplicationTypeCreateInput,
    ApplicationTypeUpdateInput,
    ChecklistItemInput,
    ChecklistItemUpdateInput,
} from "../dto/applicationtype";

const recordOf = (value: unknown): Record<string, unknown> | null => {
    if (value === null || typeof value !== "object" || Array.isArray(value)) {
        return null;
    }

    return value as Record<string, unknown>;
};

const parseText = (value: unknown, maxLength: number): string | null => {
    if (typeof value !== "string") {
        return null;
    }

    const text = value.trim();
    return text.length > 0 && text.length <= maxLength ? text : null;
};

const isValidSlug = (slug: string): boolean =>
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);

export { parsePositiveId } from "../../common/validation/parsepositiveid";

export const parseApplicationTypeCreate = (
    body: unknown,
): ApplicationTypeCreateInput | null => {
    const data = recordOf(body);
    const allowedFields = ["name", "slug", "description"];

    if (!data || Object.keys(data).some((key) => !allowedFields.includes(key))) {
        return null;
    }

    const name = parseText(data.name, 150);
    const slug =
        data.slug === undefined
            ? name?.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
            : parseText(data.slug, 150);
    const description =
        data.description === undefined || data.description === null
            ? null
            : parseText(data.description, 2000);

    if (
        !name ||
        !slug ||
        !isValidSlug(slug) ||
        (data.description !== undefined && data.description !== null && !description)
    ) {
        return null;
    }

    return { name, slug, description };
};

export const parseApplicationTypeUpdate = (
    body: unknown,
): ApplicationTypeUpdateInput | null => {
    const data = recordOf(body);
    const allowedFields = ["name", "slug", "description", "isActive"];

    if (
        !data ||
        Object.keys(data).length === 0 ||
        Object.keys(data).some((key) => !allowedFields.includes(key))
    ) {
        return null;
    }

    const update: ApplicationTypeUpdateInput = {};

    if (data.name !== undefined) {
        const name = parseText(data.name, 150);
        if (!name) return null;
        update.name = name;
    }

    if (data.slug !== undefined) {
        const slug = parseText(data.slug, 150);
        if (!slug || !isValidSlug(slug)) return null;
        update.slug = slug;
    }

    if (data.description !== undefined) {
        if (data.description !== null && typeof data.description !== "string") {
            return null;
        }
        if (typeof data.description === "string" && data.description.length > 2000) {
            return null;
        }
        update.description =
            typeof data.description === "string" ? data.description.trim() || null : null;
    }

    if (data.isActive !== undefined) {
        if (typeof data.isActive !== "boolean") return null;
        update.isActive = data.isActive;
    }

    return update;
};

export const parseChecklistItemCreate = (body: unknown): ChecklistItemInput | null => {
    const data = recordOf(body);
    const allowedFields = ["label", "description", "isRequired", "sortOrder"];

    if (!data || Object.keys(data).some((key) => !allowedFields.includes(key))) {
        return null;
    }

    const label = parseText(data.label, 200);
    const description =
        data.description === undefined || data.description === null
            ? null
            : parseText(data.description, 2000);
    const isRequired = data.isRequired === undefined ? true : data.isRequired;
    const sortOrder = data.sortOrder === undefined ? 0 : data.sortOrder;

    if (
        !label ||
        (data.description !== undefined && data.description !== null && !description) ||
        typeof isRequired !== "boolean" ||
        typeof sortOrder !== "number" ||
        !Number.isInteger(sortOrder) ||
        sortOrder < 0
    ) {
        return null;
    }

    return { label, description, isRequired, sortOrder };
};

export const parseChecklistItemUpdate = (
    body: unknown,
): ChecklistItemUpdateInput | null => {
    const data = recordOf(body);
    const allowedFields = ["label", "description", "isRequired", "sortOrder"];

    if (
        !data ||
        Object.keys(data).length === 0 ||
        Object.keys(data).some((key) => !allowedFields.includes(key))
    ) {
        return null;
    }

    const update: ChecklistItemUpdateInput = {};

    if (data.label !== undefined) {
        const label = parseText(data.label, 200);
        if (!label) return null;
        update.label = label;
    }

    if (data.description !== undefined) {
        if (data.description !== null && typeof data.description !== "string") {
            return null;
        }
        if (typeof data.description === "string" && data.description.length > 2000) {
            return null;
        }
        update.description =
            typeof data.description === "string" ? data.description.trim() || null : null;
    }

    if (data.isRequired !== undefined) {
        if (typeof data.isRequired !== "boolean") return null;
        update.isRequired = data.isRequired;
    }

    if (data.sortOrder !== undefined) {
        if (
            typeof data.sortOrder !== "number" ||
            !Number.isInteger(data.sortOrder) ||
            data.sortOrder < 0
        ) {
            return null;
        }
        update.sortOrder = data.sortOrder;
    }

    return update;
};
