export type ApplicationData = Record<string, unknown>;

export interface ApplicationCreateInput {
    applicationTypeId: number;
    data: ApplicationData;
}

export interface ApplicationUpdateInput {
    data: ApplicationData;
}
