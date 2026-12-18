import type { WhereOptions } from "sequelize";
import { FieldMapping } from "../models/FieldMapping";
import { DocumentRequirement } from "../../document-config/models/DocumentRequirement";
import { AppError } from "../../common/errors";
import type { FieldMappingInput, FieldMappingUpdateInput } from "../dto/fieldmapping";

export class FieldMappingService {
    async listForRequirement(documentRequirementId: number): Promise<FieldMapping[]> {
        const requirement = await DocumentRequirement.findByPk(documentRequirementId);
        if (!requirement) {
            throw AppError.notFound("Document requirement not found");
        }

        return FieldMapping.findAll({
            where: { documentRequirementId } as WhereOptions,
            order: [
                ["sortOrder", "ASC"],
                ["id", "ASC"],
            ],
        });
    }

    async create(
        documentRequirementId: number,
        input: FieldMappingInput,
    ): Promise<FieldMapping> {
        const requirement = await DocumentRequirement.findByPk(documentRequirementId);
        if (!requirement) {
            throw AppError.notFound("Document requirement not found");
        }

        return FieldMapping.create({ documentRequirementId, ...input });
    }

    async update(
        mappingId: number,
        input: FieldMappingUpdateInput,
    ): Promise<FieldMapping> {
        const mapping = await FieldMapping.findByPk(mappingId);
        if (!mapping) {
            throw AppError.notFound("Field mapping not found");
        }

        await mapping.update(input);
        return mapping;
    }

    async remove(mappingId: number): Promise<void> {
        const deleted = await FieldMapping.destroy({ where: { id: mappingId } as WhereOptions });
        if (deleted === 0) {
            throw AppError.notFound("Field mapping not found");
        }
    }

    async activeMappingsForRequirements(
        documentRequirementIds: number[],
    ): Promise<FieldMapping[]> {
        if (documentRequirementIds.length === 0) return [];

        return FieldMapping.findAll({
            where: {
                documentRequirementId: documentRequirementIds,
                isActive: true,
            } as WhereOptions,
            order: [["sortOrder", "ASC"]],
        });
    }
}

export const fieldMappingService = new FieldMappingService();
