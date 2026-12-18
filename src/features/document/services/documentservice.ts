import { createHash } from "node:crypto";
import { Op, type WhereOptions } from "sequelize";
import { Document } from "../models/Document";
import { DocumentExtraction } from "../models/DocumentExtraction";
import { ExtractedField } from "../models/ExtractedField";
import { Application } from "../../application/models/Application";
import { DocumentRequirement } from "../../document-config/models/DocumentRequirement";
import { DocumentCategory } from "../../document-config/models/DocumentCategory";
import { DocumentStatus } from "../../common/documentstatus";
import { EDITABLE_APPLICATION_STATUSES } from "../../common/applicationstatus";
import { UserRole } from "../../common/userroles";
import { AppError } from "../../common/errors";
import { localStorage } from "../../../integrations/storage/localstorage";
import type { AuthenticatedUser } from "../../auth/dto/user";

export interface UploadDocumentInput {
    applicationId: number;
    documentRequirementId: number;
    uploadedBy: AuthenticatedUser;
    file: {
        buffer: Buffer;
        originalName: string;
        mimeType: string;
        sizeBytes: number;
    };
}

const withRelations = [
    {
        model: DocumentRequirement,
        as: "requirement",
        required: false,
        include: [{ model: DocumentCategory, as: "category", required: false }],
    },
    { model: DocumentExtraction, as: "extraction", required: false },
    { model: ExtractedField, as: "fields", required: false },
];

export class DocumentService {
    async upload(input: UploadDocumentInput): Promise<Document> {
        const application = await Application.findByPk(input.applicationId);
        if (!application) {
            throw AppError.notFound("Application not found");
        }
        if (application.userId !== input.uploadedBy.id) {
            throw AppError.forbidden("You can only upload documents to your own application");
        }
        if (!EDITABLE_APPLICATION_STATUSES.includes(application.status)) {
            throw AppError.conflict(
                "Documents can only be added while the application is a draft or awaiting corrections",
            );
        }

        const requirement = await DocumentRequirement.findByPk(input.documentRequirementId);
        if (!requirement) {
            throw AppError.notFound("Document requirement not found");
        }
        if (requirement.applicationTypeId !== application.applicationTypeId) {
            throw AppError.badRequest("This document requirement belongs to a different application type");
        }

        const accepted = requirement.acceptedMimeTypes ?? [];
        if (accepted.length > 0 && !accepted.includes(input.file.mimeType)) {
            throw AppError.badRequest(
                `Unsupported file type ${input.file.mimeType}. Accepted: ${accepted.join(", ")}`,
            );
        }

        const maxBytes = requirement.maxFileSizeMb * 1024 * 1024;
        if (input.file.sizeBytes > maxBytes) {
            throw AppError.badRequest(
                `The file is larger than the ${requirement.maxFileSizeMb}MB limit for this document`,
            );
        }

        const checksum = createHash("sha256").update(input.file.buffer).digest("hex");
        const stored = await localStorage.save(input.file.buffer, input.file.originalName);

        return Document.create({
            applicationId: input.applicationId,
            documentRequirementId: input.documentRequirementId,
            uploadedById: input.uploadedBy.id,
            originalName: input.file.originalName.slice(0, 255),
            storageKey: stored.storageKey,
            mimeType: input.file.mimeType,
            sizeBytes: input.file.sizeBytes,
            checksum,
            status: DocumentStatus.UPLOADED,
        });
    }

    async listForApplication(applicationId: number): Promise<Document[]> {
        return Document.findAll({
            where: { applicationId } as WhereOptions,
            include: withRelations,
            order: [
                ["createdAt", "ASC"],
                [{ model: ExtractedField, as: "fields" }, "fieldKey", "ASC"],
            ],
        });
    }

    async findAccessible(documentId: number, requester: AuthenticatedUser): Promise<Document> {
        const document = await Document.findByPk(documentId, { include: withRelations });
        if (!document) {
            throw AppError.notFound("Document not found");
        }

        if (requester.role === UserRole.APPLICANT) {
            const application = await Application.findByPk(document.applicationId);
            if (!application || application.userId !== requester.id) {
                throw AppError.notFound("Document not found");
            }
        }

        return document;
    }

    async getDetail(documentId: number, requester: AuthenticatedUser): Promise<Document> {
        return this.findAccessible(documentId, requester);
    }

    async remove(documentId: number, requester: AuthenticatedUser): Promise<void> {
        const document = await this.findAccessible(documentId, requester);

        const application = await Application.findByPk(document.applicationId);
        if (requester.role === UserRole.APPLICANT) {
            if (!application || !EDITABLE_APPLICATION_STATUSES.includes(application.status)) {
                throw AppError.conflict(
                    "Documents cannot be removed once the application has been submitted",
                );
            }
        }

        await localStorage.remove(document.storageKey);
        await document.destroy();
    }

    async readFile(document: Document): Promise<Buffer> {
        return localStorage.read(document.storageKey);
    }

    async markStatus(documentId: number, status: DocumentStatus): Promise<void> {
        await Document.update({ status }, { where: { id: documentId } as WhereOptions });
    }
}

export const documentService = new DocumentService();
