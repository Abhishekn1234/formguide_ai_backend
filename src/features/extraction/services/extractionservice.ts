import { Op, type WhereOptions } from "sequelize";
import { Document } from "../../document/models/Document";
import { DocumentExtraction } from "../../document/models/DocumentExtraction";
import { ExtractedField } from "../../document/models/ExtractedField";
import { DocumentRequirement } from "../../document-config/models/DocumentRequirement";
import { DocumentCategory } from "../../document-config/models/DocumentCategory";
import { FieldMapping } from "../../field-mapping/models/FieldMapping";
import { DocumentStatus } from "../../common/documentstatus";
import { ExtractionStatus } from "../../common/extractionstatus";
import { NotificationType } from "../../common/notificationtype";
import { AuditAction } from "../../common/auditaction";
import { AppError } from "../../common/errors";
import { normalizeDateOnly } from "../../common/validation/dates";
import { extractText } from "../../../integrations/ocr/text";
import { harvestFields } from "../../../integrations/ocr/extractfields";
import { classifyDocument } from "../../../integrations/ocr/classify";
import { auditService } from "../../audit/services/auditservice";
import { notificationService } from "../../notification/services/notificationservice";
import { documentService } from "../../document/services/documentservice";
import type { AuthenticatedUser } from "../../auth/dto/user";

export interface FieldRow {
    fieldKey: string;
    fieldLabel: string;
    rawValue: string | null;
    normalizedValue: string | null;
    confidence: number;
    sourcePage: number | null;
    needsManualReview: boolean;
}

export interface ManualFieldInput {
    fieldKey: string;
    fieldLabel: string;
    value: string;
}

interface ExtractionValues {
    engine?: string;
    rawText?: string | null;
    textLength?: number;
    pageCount?: number;
    classification?: string | null;
    classificationConfidence?: number | null;
    confidence?: number | null;
    status?: ExtractionStatus;
    errorMessage?: string | null;
    processedAt?: Date | null;
}

const relationIncludes = [
    {
        model: DocumentRequirement,
        as: "requirement",
        required: false,
        include: [
            { model: DocumentCategory, as: "category", required: false },
            { model: FieldMapping, as: "fieldMappings", required: false },
        ],
    },
];

export class ExtractionService {
    private mergeMappings(
        harvested: FieldRow[],
        mappings: FieldMapping[],
        text: string,
    ): FieldRow[] {
        const byKey = new Map(harvested.map((field) => [field.fieldKey, field]));

        for (const mapping of mappings) {
            if (!mapping.isActive) continue;

            if (mapping.extractorPattern) {
                try {
                    const pattern = new RegExp(mapping.extractorPattern, "i");
                    const match = pattern.exec(text);
                    const value = match?.[1] ?? match?.[0];
                    if (value) {
                        byKey.set(mapping.targetKey, {
                            fieldKey: mapping.targetKey,
                            fieldLabel: mapping.label,
                            rawValue: value.trim(),
                            normalizedValue: value.trim(),
                            confidence: 0.8,
                            sourcePage: null,
                            needsManualReview: true,
                        });
                        continue;
                    }
                } catch {
                }
            }

            if (!byKey.has(mapping.targetKey) && mapping.isRequired) {
                byKey.set(mapping.targetKey, {
                    fieldKey: mapping.targetKey,
                    fieldLabel: mapping.label,
                    rawValue: null,
                    normalizedValue: null,
                    confidence: 0,
                    sourcePage: null,
                    needsManualReview: true,
                });
            }
        }

        return [...byKey.values()];
    }

    private async persistExtraction(
        documentId: number,
        values: ExtractionValues,
    ): Promise<DocumentExtraction> {
        const existing = await DocumentExtraction.findOne({
            where: { documentId } as WhereOptions,
        });

        if (existing) {
            await existing.update(values);
            return existing;
        }

        return DocumentExtraction.create({
            documentId,
            engine: values.engine ?? "pending",
            rawText: values.rawText ?? null,
            textLength: values.textLength ?? 0,
            pageCount: values.pageCount ?? 0,
            classification: values.classification ?? null,
            classificationConfidence: values.classificationConfidence ?? null,
            confidence: values.confidence ?? null,
            status: values.status ?? ExtractionStatus.PENDING,
            errorMessage: values.errorMessage ?? null,
            processedAt: values.processedAt ?? null,
        });
    }

    async process(documentId: number): Promise<DocumentExtraction> {
        const document = await Document.findByPk(documentId, { include: relationIncludes });
        if (!document) {
            throw AppError.notFound("Document not found");
        }

        const requirement = document.requirement;
        const mappings = requirement?.fieldMappings ?? [];

        await documentService.markStatus(document.id, DocumentStatus.PROCESSING);
        await this.persistExtraction(document.id, {
            engine: "pending",
            status: ExtractionStatus.RUNNING,
            errorMessage: null,
        });

        try {
            const buffer = await documentService.readFile(document);
            const textResult = await extractText(buffer, document.mimeType, document.originalName);
            const text = textResult.text ?? "";

            const classification = await classifyDocument(text, {
                requirementTitle: requirement?.title ?? document.originalName,
                categorySlug: requirement?.category?.slug ?? null,
            });

            const harvested = this.mergeMappings(
                text ? harvestFields(text) : [],
                mappings,
                text,
            );

            const confirmed = await ExtractedField.findAll({
                where: { documentId: document.id } as WhereOptions,
            });
            const confirmedKeys = new Set(
                confirmed.filter((field) => field.confirmedAt !== null).map((field) => field.fieldKey),
            );

            await ExtractedField.destroy({
                where: { documentId: document.id, confirmedAt: { [Op.is]: null } } as WhereOptions,
            });

            const rows = harvested.filter((field) => !confirmedKeys.has(field.fieldKey));
            if (rows.length > 0) {
                await ExtractedField.bulkCreate(
                    rows.map((field) => ({
                        documentId: document.id,
                        fieldKey: field.fieldKey,
                        fieldLabel: field.fieldLabel,
                        rawValue: field.rawValue,
                        normalizedValue: field.normalizedValue,
                        confidence: field.confidence,
                        sourcePage: field.sourcePage,
                        needsManualReview: field.needsManualReview,
                        confirmedById: null,
                        confirmedAt: null,
                    })),
                );
            }

            const confidence =
                harvested.length > 0
                    ? harvested.reduce((total, field) => total + field.confidence, 0) / harvested.length
                    : null;

            const extraction = await this.persistExtraction(document.id, {
                engine: textResult.engine,
                rawText: textResult.text,
                textLength: text.length,
                pageCount: textResult.pageCount,
                classification: classification.category,
                classificationConfidence: classification.confidence,
                confidence,
                status: textResult.status,
                errorMessage: textResult.errorMessage,
                processedAt: new Date(),
            });

            const usable = textResult.status !== ExtractionStatus.FAILED;
            await documentService.markStatus(
                document.id,
                usable ? DocumentStatus.PROCESSED : DocumentStatus.FAILED,
            );

            await auditService.record({
                actorId: null,
                action: AuditAction.DOCUMENT_EXTRACTED,
                entityType: "document",
                entityId: document.id,
                after: {
                    status: extraction.status,
                    engine: extraction.engine,
                    fields: rows.length,
                    classification: classification.category,
                },
            });

            await notificationService.notify({
                userId: document.uploadedById,
                type: usable
                    ? NotificationType.DOCUMENT_PROCESSED
                    : NotificationType.DOCUMENT_FAILED,
                title: usable ? "Document processed" : "Document could not be read",
                body: usable
                    ? `"${document.originalName}" was read successfully. ${rows.length} field(s) need your confirmation.`
                    : `"${document.originalName}" could not be read. ${textResult.errorMessage ?? ""}`.trim(),
                entityType: "document",
                entityId: document.id,
            });

            return extraction;
        } catch (error) {
            const message =
                error instanceof Error ? error.message : "Unexpected extraction failure";
            await documentService.markStatus(document.id, DocumentStatus.FAILED);

            return this.persistExtraction(document.id, {
                status: ExtractionStatus.FAILED,
                errorMessage: message,
                processedAt: new Date(),
            });
        }
    }

    async listFields(
        documentId: number,
        requester: AuthenticatedUser,
    ): Promise<ExtractedField[]> {
        await documentService.findAccessible(documentId, requester);
        return ExtractedField.findAll({
            where: { documentId } as WhereOptions,
            order: [["fieldKey", "ASC"]],
        });
    }

    async confirmField(
        documentId: number,
        fieldId: number,
        requester: AuthenticatedUser,
        value: string | null,
    ): Promise<ExtractedField> {
        const document = await documentService.findAccessible(documentId, requester);
        const field = await ExtractedField.findOne({
            where: { id: fieldId, documentId: document.id } as WhereOptions,
        });

        if (!field) {
            throw AppError.notFound("Extracted field not found");
        }

        if (value !== null) {
            const trimmed = value.trim();
            if (!trimmed) {
                throw AppError.badRequest("Provide a value to confirm this field");
            }
            field.normalizedValue = normalizeDateOnly(trimmed) ?? trimmed.slice(0, 500);
            field.rawValue = trimmed;
            field.confidence = 1;
        }

        if (!field.normalizedValue) {
            throw AppError.badRequest("This field has no extracted value to confirm");
        }

        field.needsManualReview = false;
        field.confirmedById = requester.id;
        field.confirmedAt = new Date();
        await field.save();

        await auditService.record({
            actorId: requester.id,
            actorRole: requester.role,
            action: AuditAction.FIELD_CONFIRMED,
            entityType: "document",
            entityId: document.id,
            after: { fieldKey: field.fieldKey, value: field.normalizedValue },
        });

        return field;
    }

    async addManualField(
        documentId: number,
        requester: AuthenticatedUser,
        input: ManualFieldInput,
    ): Promise<ExtractedField> {
        const document = await documentService.findAccessible(documentId, requester);

        const existing = await ExtractedField.findOne({
            where: { documentId: document.id, fieldKey: input.fieldKey } as WhereOptions,
        });

        const values = {
            fieldLabel: input.fieldLabel,
            rawValue: input.value,
            normalizedValue: input.value,
            confidence: 1,
            needsManualReview: false,
            confirmedById: requester.id,
            confirmedAt: new Date(),
        };

        const field = existing
            ? await existing.update(values)
            : await ExtractedField.create({
                  documentId: document.id,
                  fieldKey: input.fieldKey,
                  sourcePage: null,
                  ...values,
              });

        await auditService.record({
            actorId: requester.id,
            actorRole: requester.role,
            action: AuditAction.FIELD_MANUALLY_ENTERED,
            entityType: "document",
            entityId: document.id,
            after: { fieldKey: input.fieldKey, value: input.value },
        });

        return field;
    }
}

export const extractionService = new ExtractionService();
