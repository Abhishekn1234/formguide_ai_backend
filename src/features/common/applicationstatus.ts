export enum ApplicationStatus {
    DRAFT = "draft",
    SUBMITTED = "submitted",
    PROCESSING = "processing",
    UNDER_REVIEW = "under_review",
    NEEDS_CORRECTION = "needs_correction",
    APPROVED = "approved",
    REJECTED = "rejected",
}

export const EDITABLE_APPLICATION_STATUSES: readonly ApplicationStatus[] = [
    ApplicationStatus.DRAFT,
    ApplicationStatus.NEEDS_CORRECTION,
];
