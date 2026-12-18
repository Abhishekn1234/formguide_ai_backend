import type { WhereOptions } from "sequelize";
import { ApplicationType } from "../../application-type/models/ApplicationType";
import { DocumentCategory } from "../models/DocumentCategory";
import { DocumentRequirement } from "../models/DocumentRequirement";
import { DocumentRule } from "../models/DocumentRule";
import { AppError } from "../../common/errors";
import type {
    DocumentCategoryCreateInput,
    DocumentCategoryUpdateInput,
    DocumentRequirementCreateInput,
    DocumentRequirementUpdateInput,
} from "../dto/documentconfig";
import type {
    DocumentRuleInput,
    DocumentRuleUpdateInput,
} from "../validation/parsedocumentrule";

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

    async listRules(filter: {
        applicationTypeId: number | null;
        documentRequirementId: number | null;
    }): Promise<DocumentRule[]> {
        const where: Record<string, unknown> = {};

        if (filter.applicationTypeId) where.applicationTypeId = filter.applicationTypeId;
        if (filter.documentRequirementId) where.documentRequirementId = filter.documentRequirementId;

        return DocumentRule.findAll({
            where: where as WhereOptions,
            order: [
                ["sortOrder", "ASC"],
                ["id", "ASC"],
            ],
        });
    }

    private async assertRuleScope(input: {
        applicationTypeId: number | null;
        documentRequirementId: number | null;
    }): Promise<void> {
        if (input.applicationTypeId === null && input.documentRequirementId === null) {
            throw AppError.badRequest(
                "A rule must target either an application type or a document requirement",
            );
        }

        if (input.applicationTypeId !== null) {
            const applicationType = await ApplicationType.findByPk(input.applicationTypeId);
            if (!applicationType) {
                throw AppError.notFound("Application type not found");
            }
        }

        if (input.documentRequirementId !== null) {
            const requirement = await DocumentRequirement.findByPk(input.documentRequirementId);
            if (!requirement) {
                throw AppError.notFound("Document requirement not found");
            }
        }
    }

    async createRule(input: DocumentRuleInput): Promise<DocumentRule> {
        await this.assertRuleScope(input);
        return DocumentRule.create(input);
    }

    async updateRule(ruleId: number, input: DocumentRuleUpdateInput): Promise<DocumentRule> {
        const rule = await DocumentRule.findByPk(ruleId);
        if (!rule) {
            throw AppError.notFound("Document rule not found");
        }

        await this.assertRuleScope({
            applicationTypeId: input.applicationTypeId ?? rule.applicationTypeId,
            documentRequirementId: input.documentRequirementId ?? rule.documentRequirementId,
        });

        await rule.update(input);
        return rule;
    }

    async deleteRule(ruleId: number): Promise<void> {
        const deleted = await DocumentRule.destroy({ where: { id: ruleId } as WhereOptions });
        if (deleted === 0) {
            throw AppError.notFound("Document rule not found");
        }
    }
}
