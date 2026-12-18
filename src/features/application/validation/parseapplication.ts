import type {
    ApplicationCreateInput,
    ApplicationData,
    ApplicationUpdateInput,
} from "../dto/application";
import { parseRecord } from "../../common/validation/parseobject";

const parseApplicationData = (value: unknown): ApplicationData | null => {
    const data = parseRecord(value);
    if (!data) return null;
    return data;
};

export const parseApplicationCreate = (body: unknown): ApplicationCreateInput | null => {
    const input = parseRecord(body);
    if (
        !input ||
        Object.keys(input).some((key) => !["applicationTypeId", "data"].includes(key)) ||
        typeof input.applicationTypeId !== "number" ||
        !Number.isSafeInteger(input.applicationTypeId) ||
        input.applicationTypeId < 1
    ) {
        return null;
    }

    const data = input.data === undefined ? {} : parseApplicationData(input.data);
    if (!data) return null;

    return { applicationTypeId: input.applicationTypeId, data };
};

export const parseApplicationUpdate = (body: unknown): ApplicationUpdateInput | null => {
    const input = parseRecord(body);
    if (
        !input ||
        Object.keys(input).length !== 1 ||
        !Object.hasOwn(input, "data")
    ) {
        return null;
    }

    const data = parseApplicationData(input.data);
    return data ? { data } : null;
};
