export interface UploadDocumentRequestDto {
    applicationId?: unknown;
    documentRequirementId?: unknown;
}

export interface ConfirmExtractedFieldRequestDto {
    value?: unknown;
}

export interface AddManualFieldRequestDto {
    fieldKey?: unknown;
    fieldLabel?: unknown;
    value?: unknown;
}
