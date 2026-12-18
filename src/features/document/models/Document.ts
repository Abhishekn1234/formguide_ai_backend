import { DataTypes } from "sequelize";
import { sequelize } from "../../config/db";
import { DocumentStatus } from "../../common/documentstatus";
import { Document } from "../schemas/Document";

export { Document };

Document.init(
    {
        id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
        applicationId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: "applications", key: "id" },
            onDelete: "CASCADE",
        },
        documentRequirementId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: "document_requirements", key: "id" },
            onDelete: "RESTRICT",
        },
        uploadedById: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: "users", key: "id" },
            onDelete: "RESTRICT",
        },
        originalName: { type: DataTypes.STRING(255), allowNull: false },
        storageKey: { type: DataTypes.STRING(500), allowNull: false, unique: true },
        mimeType: { type: DataTypes.STRING(120), allowNull: false },
        sizeBytes: { type: DataTypes.INTEGER, allowNull: false },
        checksum: { type: DataTypes.STRING(64), allowNull: false },
        status: {
            type: DataTypes.ENUM(...Object.values(DocumentStatus)),
            allowNull: false,
            defaultValue: DocumentStatus.UPLOADED,
        },
        createdAt: { type: DataTypes.DATE, allowNull: false },
        updatedAt: { type: DataTypes.DATE, allowNull: false },
    },
    {
        sequelize,
        modelName: "Document",
        tableName: "documents",
        timestamps: true,
        indexes: [{ fields: ["applicationId"] }, { fields: ["documentRequirementId"] }],
    },
);
