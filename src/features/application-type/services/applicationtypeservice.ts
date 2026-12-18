import { ApplicationType } from "../models/ApplicationType";
import { ChecklistItem } from "../models/ChecklistItem";
import { DocumentCategory } from "../../document-config/models/DocumentCategory";
import { DocumentRequirement } from "../../document-config/models/DocumentRequirement";
import type {
    ApplicationTypeCreateInput,
    ApplicationTypeUpdateInput,
    ChecklistItemInput,
    ChecklistItemUpdateInput,
} from "../dto/applicationtype";

export class ApplicationTypeService {
    async list(includeInactive: boolean): Promise<ApplicationType[]> {
        return ApplicationType.findAll({
            ...(includeInactive ? {} : { where: { isActive: true } }),
            order: [["name", "ASC"]],
        });
    }

    async get(id: number, includeInactive: boolean): Promise<ApplicationType | null> {
        return ApplicationType.findOne({
            where: includeInactive ? { id } : { id, isActive: true },
            include: [
                { model: ChecklistItem, as: "checklist", required: false },
                {
                    model: DocumentRequirement,
                    as: "documentRequirements",
                    required: false,
                    include: [{ model: DocumentCategory, as: "category", required: false }],
                },
            ],
            order: [
                [{ model: ChecklistItem, as: "checklist" }, "sortOrder", "ASC"],
                [{ model: DocumentRequirement, as: "documentRequirements" }, "sortOrder", "ASC"],
            ],
        });
    }

    async create(input: ApplicationTypeCreateInput): Promise<ApplicationType> {
        return ApplicationType.create(input);
    }

    async update(
        id: number,
        input: ApplicationTypeUpdateInput,
    ): Promise<ApplicationType | null> {
        const type = await ApplicationType.findByPk(id);
        if (!type) return null;
        await type.update(input);
        return type;
    }

    async addChecklistItem(
        applicationTypeId: number,
        input: ChecklistItemInput,
    ): Promise<ChecklistItem | null> {
        const type = await ApplicationType.findByPk(applicationTypeId);
        if (!type) return null;
        return ChecklistItem.create({ applicationTypeId, ...input });
    }

    async updateChecklistItem(
        applicationTypeId: number,
        itemId: number,
        input: ChecklistItemUpdateInput,
    ): Promise<ChecklistItem | null> {
        const item = await ChecklistItem.findOne({ where: { id: itemId, applicationTypeId } });
        if (!item) return null;
        await item.update(input);
        return item;
    }

    async deleteChecklistItem(applicationTypeId: number, itemId: number): Promise<boolean> {
        const deleted = await ChecklistItem.destroy({ where: { id: itemId, applicationTypeId } });
        return deleted > 0;
    }
}
