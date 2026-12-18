import { DataTypes } from "sequelize";
import { sequelize } from "../../config/db";
import { AiExplanation } from "../schemas/AiExplanation";

export { AiExplanation };

AiExplanation.init(
    {
        id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
        issueId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            unique: true,
            references: { model: "validation_issues", key: "id" },
            onDelete: "CASCADE",
        },
        provider: { type: DataTypes.STRING(40), allowNull: false },
        model: { type: DataTypes.STRING(80), allowNull: true },
        promptVersion: { type: DataTypes.STRING(20), allowNull: false },
        explanation: { type: DataTypes.TEXT, allowNull: false },
        suggestion: { type: DataTypes.TEXT, allowNull: true },
        generated: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        confidence: { type: DataTypes.FLOAT, allowNull: true },
        createdAt: { type: DataTypes.DATE, allowNull: false },
    },
    {
        sequelize,
        modelName: "AiExplanation",
        tableName: "ai_explanations",
        timestamps: true,
        updatedAt: false,
    },
);
