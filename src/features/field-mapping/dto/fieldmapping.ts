import type { FieldDataType } from "../../common/fielddatatype";

export interface FieldMappingInput {
    targetKey: string;
    fieldKey: string;
    label: string;
    dataType: FieldDataType;
    extractorPattern: string | null;
    isRequired: boolean;
    isActive: boolean;
    sortOrder: number;
}

export type FieldMappingUpdateInput = Partial<FieldMappingInput>;
