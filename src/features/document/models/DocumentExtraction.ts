import { DataTypes } from "sequelize";
import { sequelize } from "../../config/db";
import { ExtractionStatus } from "../../common/extractionstatus";
import { DocumentExtraction } from "../schemas/DocumentExtraction";

export { DocumentExtraction };

DocumentExtraction.init(
    {
        id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
        documentId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            unique: true,
            references: { model: "documents", key: "id" },
            onDelete: "CASCADE",
        },
        engine: { type: DataTypes.STRING(60), allowNull: false },
        rawText: { type: DataTypes.TEXT, allowNull: true },
        textLength: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
        pageCount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
        classification: { type: DataTypes.STRING(80), allowNull: true },
        classificationConfidence: { type: DataTypes.FLOAT, allowNull: true },
        confidence: { type: DataTypes.FLOAT, allowNull: true },
        status: {
            type: DataTypes.ENUM(...Object.values(ExtractionStatus)),
            allowNull: false,
            defaultValue: ExtractionStatus.PENDING,
        },
        errorMessage: { type: DataTypes.TEXT, allowNull: true },
        processedAt: { type: DataTypes.DATE, allowNull: true },
    },
    {
        sequelize,
        modelName: "DocumentExtraction",
        tableName: "document_extractions",
        timestamps: true,
    },
);
