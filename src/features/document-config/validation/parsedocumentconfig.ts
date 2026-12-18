import type {
    DocumentCategoryCreateInput,
    DocumentCategoryUpdateInput,
    DocumentRequirementCreateInput,
    DocumentRequirementUpdateInput,
} from "../dto/documentconfig";
import { parsePositiveId } from "../../common/validation/parsepositiveid";

const toRecord = (value: unknown): Record<string, unknown> | null => {
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    return value as Record<string, unknown>;
};

const parseText = (value: unknown, maxLength: number): string | null => {
    if (typeof value !== "string") return null;
    const text = value.trim();
    return text && text.length <= maxLength ? text : null;
};

const toSlug = (name: string): string =>
    name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const isSlug = (slug: string): boolean => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);

export const parseDocumentCategoryCreate = (
    body: unknown,
): DocumentCategoryCreateInput | null => {
    const data = toRecord(body);
    if (!data || Object.keys(data).some((key) => !["name", "slug", "description"].includes(key))) return null;

    const name = parseText(data.name, 150);
    const slug = data.slug === undefined ? (name ? toSlug(name) : null) : parseText(data.slug, 150);
    const description = data.description == null ? null : parseText(data.description, 2000);

    if (
        !name || !slug || !isSlug(slug) ||
        (data.description !== undefined && data.description !== null && !description)
    ) return null;

    return { name, slug, description };
};

export const parseDocumentCategoryUpdate = (
    body: unknown,
): DocumentCategoryUpdateInput | null => {
    const data = toRecord(body);
    const allowedFields = ["name", "slug", "description", "isActive"];
    if (
        !data || Object.keys(data).length === 0 ||
        Object.keys(data).some((key) => !allowedFields.includes(key))
    ) return null;

    const update: DocumentCategoryUpdateInput = {};
    if (data.name !== undefined) {
        const name = parseText(data.name, 150);
        if (!name) return null;
        update.name = name;
    }
    if (data.slug !== undefined) {
        const slug = parseText(data.slug, 150);
        if (!slug || !isSlug(slug)) return null;
        update.slug = slug;
    }
    if (data.description !== undefined) {
        if (data.description !== null && typeof data.description !== "string") return null;
        if (typeof data.description === "string" && data.description.length > 2000) return null;
        update.description = typeof data.description === "string" ? data.description.trim() || null : null;
    }
    if (data.isActive !== undefined) {
        if (typeof data.isActive !== "boolean") return null;
        update.isActive = data.isActive;
    }
    return update;
};

const parseMimeTypes = (value: unknown): string[] | null => {
    if (!Array.isArray(value) || value.length === 0 || value.length > 10) return null;
    const mimeTypes = value.map((mimeType) => typeof mimeType === "string" ? mimeType.trim().toLowerCase() : "");
    if (mimeTypes.some((mimeType) => !/^[a-z0-9.+-]+\/[a-z0-9.+-]+$/.test(mimeType))) return null;
    return [...new Set(mimeTypes)];
};

export const parseDocumentRequirementCreate = (
    body: unknown,
): DocumentRequirementCreateInput | null => {
    const data = toRecord(body);
    const allowedFields = [
        "documentCategoryId", "title", "instructions", "isRequired",
        "acceptedMimeTypes", "maxFileSizeMb", "sortOrder",
    ];
    if (!data || Object.keys(data).some((key) => !allowedFields.includes(key))) return null;

    const documentCategoryId = parsePositiveId(data.documentCategoryId);
    const title = parseText(data.title, 200);
    const instructions = data.instructions == null ? null : parseText(data.instructions, 4000);
    const isRequired = data.isRequired === undefined ? true : data.isRequired;
    const acceptedMimeTypes = data.acceptedMimeTypes === undefined
        ? ["application/pdf", "image/jpeg", "image/png"]
        : parseMimeTypes(data.acceptedMimeTypes);
    const maxFileSizeMb = data.maxFileSizeMb === undefined ? 10 : data.maxFileSizeMb;
    const sortOrder = data.sortOrder === undefined ? 0 : data.sortOrder;

    if (
        !documentCategoryId || !title ||
        (data.instructions != null && !instructions) ||
        typeof isRequired !== "boolean" || !acceptedMimeTypes ||
        typeof maxFileSizeMb !== "number" || !Number.isInteger(maxFileSizeMb) ||
        maxFileSizeMb < 1 || maxFileSizeMb > 100 ||
        typeof sortOrder !== "number" || !Number.isInteger(sortOrder) || sortOrder < 0
    ) return null;

    return { documentCategoryId, title, instructions, isRequired, acceptedMimeTypes, maxFileSizeMb, sortOrder };
};

export const parseDocumentRequirementUpdate = (
    body: unknown,
): DocumentRequirementUpdateInput | null => {
    const data = toRecord(body);
    const allowedFields = [
        "documentCategoryId", "title", "instructions", "isRequired",
        "acceptedMimeTypes", "maxFileSizeMb", "sortOrder",
    ];
    if (
        !data || Object.keys(data).length === 0 ||
        Object.keys(data).some((key) => !allowedFields.includes(key))
    ) return null;

    const update: DocumentRequirementUpdateInput = {};
    if (data.documentCategoryId !== undefined) {
        const id = parsePositiveId(data.documentCategoryId);
        if (!id) return null;
        update.documentCategoryId = id;
    }
    if (data.title !== undefined) {
        const title = parseText(data.title, 200);
        if (!title) return null;
        update.title = title;
    }
    if (data.instructions !== undefined) {
        if (data.instructions !== null && typeof data.instructions !== "string") return null;
        if (typeof data.instructions === "string" && data.instructions.length > 4000) return null;
        update.instructions = typeof data.instructions === "string" ? data.instructions.trim() || null : null;
    }
    if (data.isRequired !== undefined) {
        if (typeof data.isRequired !== "boolean") return null;
        update.isRequired = data.isRequired;
    }
    if (data.acceptedMimeTypes !== undefined) {
        const mimeTypes = parseMimeTypes(data.acceptedMimeTypes);
        if (!mimeTypes) return null;
        update.acceptedMimeTypes = mimeTypes;
    }
    if (data.maxFileSizeMb !== undefined) {
        if (typeof data.maxFileSizeMb !== "number" || !Number.isInteger(data.maxFileSizeMb) || data.maxFileSizeMb < 1 || data.maxFileSizeMb > 100) return null;
        update.maxFileSizeMb = data.maxFileSizeMb;
    }
    if (data.sortOrder !== undefined) {
        if (typeof data.sortOrder !== "number" || !Number.isInteger(data.sortOrder) || data.sortOrder < 0) return null;
        update.sortOrder = data.sortOrder;
    }
    return update;
};
