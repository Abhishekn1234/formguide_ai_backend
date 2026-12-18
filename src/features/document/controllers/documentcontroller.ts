import type { Request, Response } from "express";
import { documentService } from "../services/documentservice";
import { extractionService } from "../../extraction/services/extractionservice";
import { applicationService } from "../../application/services/applicationservice";
import { validationService } from "../../validation/services/validationservice";
import { aiService } from "../../ai/services/aiservice";
import { parsePositiveId } from "../../common/validation/parsepositiveid";
import { AuditAction } from "../../common/auditaction";
import { auditContextFrom, auditService } from "../../audit/services/auditservice";
import { getAuthenticatedUser as currentUser } from "../../common/http";
import type {
    AddManualFieldRequestDto,
    ConfirmExtractedFieldRequestDto,
    UploadDocumentRequestDto,
} from "../dto/document";

const badRequest = (res: Response, message: string): void => {
    res.status(400).json({ message });
};

export class DocumentController {
    async upload(req: Request, res: Response): Promise<void> {
        const body = (req.body ?? {}) as UploadDocumentRequestDto;
        const applicationId = parsePositiveId(body.applicationId);
        const documentRequirementId = parsePositiveId(body.documentRequirementId);

        if (!applicationId || !documentRequirementId) {
            badRequest(res, "applicationId and documentRequirementId are required");
            return;
        }

        if (!req.file) {
            badRequest(res, "Attach the document in the 'file' field of the multipart form");
            return;
        }

        const document = await documentService.upload({
            applicationId,
            documentRequirementId,
            uploadedBy: currentUser(res),
            file: {
                buffer: req.file.buffer,
                originalName: req.file.originalname,
                mimeType: req.file.mimetype,
                sizeBytes: req.file.size,
            },
        });

        await auditService.record({
            actorId: currentUser(res).id,
            actorRole: currentUser(res).role,
            action: AuditAction.DOCUMENT_UPLOADED,
            entityType: "document",
            entityId: document.id,
            after: {
                applicationId,
                documentRequirementId,
                mimeType: document.mimeType,
                sizeBytes: document.sizeBytes,
                checksum: document.checksum,
            },
            ...auditContextFrom(req),
        });

        void extractionService.process(document.id).catch((error: unknown) => {
            console.warn(
                `Extraction failed for document ${document.id}:`,
                error instanceof Error ? error.message : error,
            );
        });

        res.status(201).json({ document });
    }

    async listForApplication(req: Request, res: Response): Promise<void> {
        const applicationId = parsePositiveId(req.params.applicationId);
        if (!applicationId) {
            badRequest(res, "Invalid application id");
            return;
        }

        await applicationService.findAccessible(applicationId, currentUser(res));
        const documents = await documentService.listForApplication(applicationId);
        res.status(200).json({ documents });
    }

    async detail(req: Request, res: Response): Promise<void> {
        const documentId = parsePositiveId(req.params.documentId);
        if (!documentId) {
            badRequest(res, "Invalid document id");
            return;
        }

        const document = await documentService.getDetail(documentId, currentUser(res));
        res.status(200).json({ document });
    }

    async download(req: Request, res: Response): Promise<void> {
        const documentId = parsePositiveId(req.params.documentId);
        if (!documentId) {
            badRequest(res, "Invalid document id");
            return;
        }

        const document = await documentService.getDetail(documentId, currentUser(res));
        const buffer = await documentService.readFile(document);

        res.setHeader("content-type", document.mimeType);
        res.setHeader(
            "content-disposition",
            `inline; filename="${document.originalName.replace(/"/g, "")}"`,
        );
        res.setHeader("content-length", String(buffer.byteLength));
        res.status(200).send(buffer);
    }

    async remove(req: Request, res: Response): Promise<void> {
        const documentId = parsePositiveId(req.params.documentId);
        if (!documentId) {
            badRequest(res, "Invalid document id");
            return;
        }

        await documentService.remove(documentId, currentUser(res));

        await auditService.record({
            actorId: currentUser(res).id,
            actorRole: currentUser(res).role,
            action: AuditAction.DOCUMENT_DELETED,
            entityType: "document",
            entityId: documentId,
            ...auditContextFrom(req),
        });

        res.status(204).send();
    }

    async rerunExtraction(req: Request, res: Response): Promise<void> {
        const documentId = parsePositiveId(req.params.documentId);
        if (!documentId) {
            badRequest(res, "Invalid document id");
            return;
        }

        await documentService.getDetail(documentId, currentUser(res));
        const extraction = await extractionService.process(documentId);
        res.status(200).json({ extraction });
    }

    async listFields(req: Request, res: Response): Promise<void> {
        const documentId = parsePositiveId(req.params.documentId);
        if (!documentId) {
            badRequest(res, "Invalid document id");
            return;
        }

        const fields = await extractionService.listFields(documentId, currentUser(res));
        res.status(200).json({ fields });
    }

    async confirmField(req: Request, res: Response): Promise<void> {
        const documentId = parsePositiveId(req.params.documentId);
        const fieldId = parsePositiveId(req.params.fieldId);
        if (!documentId || !fieldId) {
            badRequest(res, "Invalid document or field id");
            return;
        }

        const body = (req.body ?? {}) as ConfirmExtractedFieldRequestDto;
        if (body.value !== undefined && typeof body.value !== "string") {
            badRequest(res, "value must be a string when provided");
            return;
        }

        const field = await extractionService.confirmField(
            documentId,
            fieldId,
            currentUser(res),
            typeof body.value === "string" ? body.value : null,
        );

        res.status(200).json({ field });
    }

    async addManualField(req: Request, res: Response): Promise<void> {
        const documentId = parsePositiveId(req.params.documentId);
        if (!documentId) {
            badRequest(res, "Invalid document id");
            return;
        }

        const body = (req.body ?? {}) as AddManualFieldRequestDto;

        if (
            typeof body.fieldKey !== "string" ||
            !body.fieldKey.trim() ||
            typeof body.fieldLabel !== "string" ||
            !body.fieldLabel.trim() ||
            typeof body.value !== "string" ||
            !body.value.trim()
        ) {
            badRequest(res, "fieldKey, fieldLabel and value are required");
            return;
        }

        const field = await extractionService.addManualField(documentId, currentUser(res), {
            fieldKey: body.fieldKey.trim().slice(0, 80),
            fieldLabel: body.fieldLabel.trim().slice(0, 120),
            value: body.value.trim().slice(0, 500),
        });

        res.status(201).json({ field });
    }

    async runChecks(req: Request, res: Response): Promise<void> {
        const documentId = parsePositiveId(req.params.documentId);
        if (!documentId) {
            badRequest(res, "Invalid document id");
            return;
        }

        const document = await documentService.getDetail(documentId, currentUser(res));
        const summary = await validationService.run(document.applicationId, currentUser(res));

        void aiService.explainInBackground(document.applicationId).catch(() => undefined);

        res.status(200).json({ summary });
    }
}

export const documentController = new DocumentController();
