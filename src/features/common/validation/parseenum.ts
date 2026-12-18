export const parseEnumValue = <Value extends string>(
    value: unknown,
    allowedValues: readonly Value[],
): Value | null => {
    if (typeof value !== "string") return null;
    return allowedValues.find((allowedValue) => allowedValue === value) ?? null;
};
