import type { Request, Response } from "express";
import { fieldMappingService } from "../services/fieldmappingservice";
import { parseFieldMappingCreate, parseFieldMappingUpdate } from "../validation/parsefieldmapping";
import { parsePositiveId } from "../../common/validation/parsepositiveid";
import { getAuthenticatedUser as currentUser } from "../../common/http";
import type { AuthenticatedUser } from "../../auth/dto/user";

export class FieldMappingController {
    async list(req: Request, res: Response): Promise<void> {
        const requirementId = parsePositiveId(req.params.documentRequirementId);
        if (!requirementId) {
            res.status(400).json({ message: "Invalid document requirement id" });
            return;
        }

        const mappings = await fieldMappingService.listForRequirement(requirementId);
        res.status(200).json({ mappings });
    }

    async create(req: Request, res: Response): Promise<void> {
        const requirementId = parsePositiveId(req.params.documentRequirementId);
        const input = parseFieldMappingCreate(req.body);
        if (!requirementId || !input) {
            res.status(400).json({
                message:
                    "Provide a lowercase snake_case targetKey, a label, a valid dataType and an optional regular expression extractorPattern",
            });
            return;
        }

        const mapping = await fieldMappingService.create(requirementId, input);
        res.status(201).json({ mapping });
    }

    async update(req: Request, res: Response): Promise<void> {
        const mappingId = parsePositiveId(req.params.mappingId);
        const input = parseFieldMappingUpdate(req.body);
        if (!mappingId || !input) {
            res.status(400).json({ message: "Provide valid field mapping fields to update" });
            return;
        }

        const mapping = await fieldMappingService.update(mappingId, input);
        res.status(200).json({ mapping });
    }

    async remove(req: Request, res: Response): Promise<void> {
        const mappingId = parsePositiveId(req.params.mappingId);
        if (!mappingId) {
            res.status(400).json({ message: "Invalid field mapping id" });
            return;
        }

        await fieldMappingService.remove(mappingId);
        res.status(204).send();
    }

    currentRequester(res: Response): AuthenticatedUser {
        return currentUser(res);
    }
}

export const fieldMappingController = new FieldMappingController();
