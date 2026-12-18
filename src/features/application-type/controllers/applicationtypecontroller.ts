import type { Request, Response } from "express";
import { UniqueConstraintError } from "sequelize";
import { ApplicationTypeService } from "../services/applicationtypeservice";
import {
    parseApplicationTypeCreate,
    parseApplicationTypeUpdate,
    parseChecklistItemCreate,
    parseChecklistItemUpdate,
    parsePositiveId,
} from "../validation/parseapplicationtype";

const service = new ApplicationTypeService();
const isAdmin = (res: Response): boolean => res.locals.authUser?.role === "admin";

export class ApplicationTypeController {
    async list(_req: Request, res: Response): Promise<void> {
        const applicationTypes = await service.list(isAdmin(res));
        res.status(200).json({ applicationTypes });
    }

    async get(req: Request, res: Response): Promise<void> {
        const id = parsePositiveId(req.params.typeId);
        if (!id) { res.status(400).json({ message: "Invalid application type id" }); return; }
        const applicationType = await service.get(id, isAdmin(res));
        if (!applicationType) { res.status(404).json({ message: "Application type not found" }); return; }
        res.status(200).json({ applicationType });
    }

    async create(req: Request, res: Response): Promise<void> {
        const input = parseApplicationTypeCreate(req.body);
        if (!input) { res.status(400).json({ message: "A valid name, URL slug, and optional description are required" }); return; }
        try {
            const applicationType = await service.create(input);
            res.status(201).json({ applicationType });
        } catch (error) {
            if (error instanceof UniqueConstraintError) { res.status(409).json({ message: "Application type name or slug already exists" }); return; }
            throw error;
        }
    }

    async update(req: Request, res: Response): Promise<void> {
        const id = parsePositiveId(req.params.typeId);
        const update = parseApplicationTypeUpdate(req.body);
        if (!id || !update) { res.status(400).json({ message: "Provide valid application type fields to update" }); return; }
        try {
            const applicationType = await service.update(id, update);
            if (!applicationType) { res.status(404).json({ message: "Application type not found" }); return; }
            res.status(200).json({ applicationType });
        } catch (error) {
            if (error instanceof UniqueConstraintError) { res.status(409).json({ message: "Application type name or slug already exists" }); return; }
            throw error;
        }
    }

    async addChecklistItem(req: Request, res: Response): Promise<void> {
        const typeId = parsePositiveId(req.params.typeId);
        const input = parseChecklistItemCreate(req.body);
        if (!typeId || !input) { res.status(400).json({ message: "Provide valid checklist item fields" }); return; }
        const item = await service.addChecklistItem(typeId, input);
        if (!item) { res.status(404).json({ message: "Application type not found" }); return; }
        res.status(201).json({ checklistItem: item });
    }

    async updateChecklistItem(req: Request, res: Response): Promise<void> {
        const typeId = parsePositiveId(req.params.typeId);
        const itemId = parsePositiveId(req.params.itemId);
        const update = parseChecklistItemUpdate(req.body);
        if (!typeId || !itemId || !update) { res.status(400).json({ message: "Provide valid checklist item fields to update" }); return; }
        const item = await service.updateChecklistItem(typeId, itemId, update);
        if (!item) { res.status(404).json({ message: "Checklist item not found" }); return; }
        res.status(200).json({ checklistItem: item });
    }

    async deleteChecklistItem(req: Request, res: Response): Promise<void> {
        const typeId = parsePositiveId(req.params.typeId);
        const itemId = parsePositiveId(req.params.itemId);
        if (!typeId || !itemId) { res.status(400).json({ message: "Invalid application type or checklist item id" }); return; }
        const deleted = await service.deleteChecklistItem(typeId, itemId);
        if (!deleted) { res.status(404).json({ message: "Checklist item not found" }); return; }
        res.status(204).send();
    }
}
