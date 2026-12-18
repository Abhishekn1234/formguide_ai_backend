import type { Request, Response } from "express";
import { UniqueConstraintError } from "sequelize";
import { DocumentConfigService } from "../services/documentconfigservice";
import {
    parseDocumentCategoryCreate,
    parseDocumentCategoryUpdate,
    parseDocumentRequirementCreate,
    parseDocumentRequirementUpdate,
} from "../validation/parsedocumentconfig";
import { parsePositiveId } from "../../common/validation/parsepositiveid";

const service = new DocumentConfigService();
const isAdmin = (res: Response): boolean => res.locals.authUser?.role === "admin";

export class DocumentConfigController {
    async listCategories(_req: Request, res: Response): Promise<void> {
        const categories = await service.listCategories(isAdmin(res));
        res.status(200).json({ categories });
    }

    async createCategory(req: Request, res: Response): Promise<void> {
        const input = parseDocumentCategoryCreate(req.body);
        if (!input) {
            res.status(400).json({ message: "Provide a valid document category name, slug, and description" });
            return;
        }

        try {
            const category = await service.createCategory(input);
            res.status(201).json({ category });
        } catch (error) {
            if (error instanceof UniqueConstraintError) {
                res.status(409).json({ message: "Document category name or slug already exists" });
                return;
            }
            throw error;
        }
    }

    async updateCategory(req: Request, res: Response): Promise<void> {
        const categoryId = parsePositiveId(req.params.categoryId);
        const input = parseDocumentCategoryUpdate(req.body);
        if (!categoryId || !input) {
            res.status(400).json({ message: "Provide a valid category id and fields to update" });
            return;
        }

        try {
            const category = await service.updateCategory(categoryId, input);
            if (!category) {
                res.status(404).json({ message: "Document category not found" });
                return;
            }
            res.status(200).json({ category });
        } catch (error) {
            if (error instanceof UniqueConstraintError) {
                res.status(409).json({ message: "Document category name or slug already exists" });
                return;
            }
            throw error;
        }
    }

    async listRequirements(req: Request, res: Response): Promise<void> {
        const applicationTypeId = parsePositiveId(req.params.applicationTypeId);
        if (!applicationTypeId) {
            res.status(400).json({ message: "Invalid application type id" });
            return;
        }
        const requirements = await service.listRequirements(applicationTypeId, isAdmin(res));
        res.status(200).json({ requirements });
    }

    async createRequirement(req: Request, res: Response): Promise<void> {
        const applicationTypeId = parsePositiveId(req.params.applicationTypeId);
        const input = parseDocumentRequirementCreate(req.body);
        if (!applicationTypeId || !input) {
            res.status(400).json({ message: "Provide a valid application type id and document requirement" });
            return;
        }

        const requirement = await service.createRequirement(applicationTypeId, input);
        if (!requirement) {
            res.status(404).json({ message: "Active application type or document category not found" });
            return;
        }
        res.status(201).json({ requirement });
    }

    async updateRequirement(req: Request, res: Response): Promise<void> {
        const requirementId = parsePositiveId(req.params.requirementId);
        const input = parseDocumentRequirementUpdate(req.body);
        if (!requirementId || !input) {
            res.status(400).json({ message: "Provide a valid requirement id and fields to update" });
            return;
        }

        const requirement = await service.updateRequirement(requirementId, input);
        if (!requirement) {
            res.status(404).json({ message: "Document requirement or active category not found" });
            return;
        }
        res.status(200).json({ requirement });
    }

    async deleteRequirement(req: Request, res: Response): Promise<void> {
        const requirementId = parsePositiveId(req.params.requirementId);
        if (!requirementId) {
            res.status(400).json({ message: "Invalid document requirement id" });
            return;
        }

        const deleted = await service.deleteRequirement(requirementId);
        if (!deleted) {
            res.status(404).json({ message: "Document requirement not found" });
            return;
        }
        res.status(204).send();
    }
}
