import { UserRole } from "../../common/userroles";
import { parseEnumValue } from "../../common/validation/parseenum";
import { parseRecord } from "../../common/validation/parseobject";
import { parsePositiveId } from "../../common/validation/parsepositiveid";

export const parseRole = (value: unknown): UserRole | null =>
    parseEnumValue(value, Object.values(UserRole));

export const parseRoleUpdate = (body: unknown): { role: UserRole } | null => {
    const data = parseRecord(body);
    if (!data) return null;
    if (Object.keys(data).some((key) => key !== "role")) return null;
    const role = parseRole(data.role);
    return role ? { role } : null;
};

export const parseUserFilter = (
    query: Record<string, unknown>,
): { role: UserRole | null } => ({
    role: parseRole(query.role),
});

export const parseUserIdParam = (value: unknown): number | null => parsePositiveId(value);

export const parseRefreshBody = (
    body: unknown,
): { refreshToken: string | null } => {
    const data = parseRecord(body);
    if (!data) {
        return { refreshToken: null };
    }
    const token = data.refreshToken;
    return { refreshToken: typeof token === "string" && token.trim() ? token.trim() : null };
};
