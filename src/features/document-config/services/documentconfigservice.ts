import { ApplicationType } from "../../application-type/models/ApplicationType";
import { DocumentCategory } from "../models/DocumentCategory";
import { DocumentRequirement } from "../models/DocumentRequirement";
import type {
    DocumentCategoryCreateInput,
    DocumentCategoryUpdateInput,
    DocumentRequirementCreateInput,
    DocumentRequirementUpdateInput,
} from "../dto/documentconfig";

export class DocumentConfigService {
    async listCategories(includeInactive: boolean): Promise<DocumentCategory[]> {
        return DocumentCategory.findAll({
            ...(includeInactive ? {} : { where: { isActive: true } }),
            order: [["name", "ASC"]],
        });
    }

    async createCategory(input: DocumentCategoryCreateInput): Promise<DocumentCategory> {
        return DocumentCategory.create(input);
    }

    async updateCategory(
        id: number,
        input: DocumentCategoryUpdateInput,
    ): Promise<DocumentCategory | null> {
        const category = await DocumentCategory.findByPk(id);
        if (!category) return null;
        await category.update(input);
        return category;
    }

    async listRequirements(applicationTypeId: number, includeInactive: boolean): Promise<DocumentRequirement[]> {
        const applicationType = await ApplicationType.findByPk(applicationTypeId);
        if (!applicationType || (!includeInactive && !applicationType.isActive)) return [];

        return DocumentRequirement.findAll({
            where: { applicationTypeId },
            include: [{
                model: DocumentCategory,
                as: "category",
                required: !includeInactive,
                ...(includeInactive ? {} : { where: { isActive: true } }),
            }],
            order: [["sortOrder", "ASC"], ["id", "ASC"]],
        });
    }

    async createRequirement(
        applicationTypeId: number,
        input: DocumentRequirementCreateInput,
    ): Promise<DocumentRequirement | null> {
        const [applicationType, category] = await Promise.all([
            ApplicationType.findByPk(applicationTypeId),
            DocumentCategory.findByPk(input.documentCategoryId),
        ]);
        if (!applicationType || !category || !category.isActive) return null;
        return DocumentRequirement.create({ applicationTypeId, ...input });
    }

    async updateRequirement(
        id: number,
        input: DocumentRequirementUpdateInput,
    ): Promise<DocumentRequirement | null> {
        const requirement = await DocumentRequirement.findByPk(id);
        if (!requirement) return null;

        if (input.documentCategoryId !== undefined) {
            const category = await DocumentCategory.findByPk(input.documentCategoryId);
            if (!category || !category.isActive) return null;
        }

        await requirement.update(input);
        return requirement;
    }

    async deleteRequirement(id: number): Promise<boolean> {
        return (await DocumentRequirement.destroy({ where: { id } })) > 0;
    }
}
