import { FieldDataType } from "../../common/fielddatatype";
import type { FieldMappingInput, FieldMappingUpdateInput } from "../dto/fieldmapping";
import { parseEnumValue } from "../../common/validation/parseenum";
import { parseRecord } from "../../common/validation/parseobject";
import { parseOptionalPattern as parsePattern } from "../../common/validation/parsepattern";

const KEY_PATTERN = /^[a-z][a-z0-9_]{1,79}$/;

const parseKey = (value: unknown): string | null => {
    if (typeof value !== "string") return null;
    const key = value.trim().toLowerCase();
    return KEY_PATTERN.test(key) ? key : null;
};

const parseLabel = (value: unknown): string | null => {
    if (typeof value !== "string") return null;
    const label = value.trim();
    return label.length > 0 && label.length <= 120 ? label : null;
};

const parseDataType = (value: unknown): FieldDataType | null => {
    return parseEnumValue(value, Object.values(FieldDataType));
};

const parseSortOrder = (value: unknown): number | null => {
    if (typeof value !== "number" || !Number.isInteger(value) || value < 0) return null;
    return value;
};

export const parseFieldMappingCreate = (body: unknown): FieldMappingInput | null => {
    const data = parseRecord(body);
    const allowed = [
        "targetKey",
        "fieldKey",
        "label",
        "dataType",
        "extractorPattern",
        "isRequired",
        "isActive",
        "sortOrder",
    ];

    if (!data || Object.keys(data).some((key) => !allowed.includes(key))) return null;

    const targetKey = parseKey(data.targetKey);
    const fieldKey = data.fieldKey === undefined ? targetKey : parseKey(data.fieldKey);
    const label = parseLabel(data.label);
    const dataType = data.dataType === undefined ? FieldDataType.TEXT : parseDataType(data.dataType);
    const extractorPattern = parsePattern(data.extractorPattern, 500);
    const isRequired = data.isRequired === undefined ? true : data.isRequired;
    const isActive = data.isActive === undefined ? true : data.isActive;
    const sortOrder = data.sortOrder === undefined ? 0 : parseSortOrder(data.sortOrder);

    if (
        !targetKey ||
        !fieldKey ||
        !label ||
        !dataType ||
        extractorPattern === undefined ||
        typeof isRequired !== "boolean" ||
        typeof isActive !== "boolean" ||
        sortOrder === null
    ) {
        return null;
    }

    return { targetKey, fieldKey, label, dataType, extractorPattern, isRequired, isActive, sortOrder };
};

export const parseFieldMappingUpdate = (body: unknown): FieldMappingUpdateInput | null => {
    const data = parseRecord(body);
    const allowed = [
        "targetKey",
        "fieldKey",
        "label",
        "dataType",
        "extractorPattern",
        "isRequired",
        "isActive",
        "sortOrder",
    ];

    if (
        !data ||
        Object.keys(data).length === 0 ||
        Object.keys(data).some((key) => !allowed.includes(key))
    ) {
        return null;
    }

    const update: FieldMappingUpdateInput = {};

    if (data.targetKey !== undefined) {
        const targetKey = parseKey(data.targetKey);
        if (!targetKey) return null;
        update.targetKey = targetKey;
    }

    if (data.fieldKey !== undefined) {
        const fieldKey = parseKey(data.fieldKey);
        if (!fieldKey) return null;
        update.fieldKey = fieldKey;
    }

    if (data.label !== undefined) {
        const label = parseLabel(data.label);
        if (!label) return null;
        update.label = label;
    }

    if (data.dataType !== undefined) {
        const dataType = parseDataType(data.dataType);
        if (!dataType) return null;
        update.dataType = dataType;
    }

    if (data.extractorPattern !== undefined) {
        const extractorPattern = parsePattern(data.extractorPattern, 500);
        if (extractorPattern === undefined) return null;
        update.extractorPattern = extractorPattern;
    }

    if (data.isRequired !== undefined) {
        if (typeof data.isRequired !== "boolean") return null;
        update.isRequired = data.isRequired;
    }

    if (data.isActive !== undefined) {
        if (typeof data.isActive !== "boolean") return null;
        update.isActive = data.isActive;
    }

    if (data.sortOrder !== undefined) {
        const sortOrder = parseSortOrder(data.sortOrder);
        if (sortOrder === null) return null;
        update.sortOrder = sortOrder;
    }

    return update;
};
