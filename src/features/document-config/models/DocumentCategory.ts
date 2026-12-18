import { DataTypes } from "sequelize";
import { sequelize } from "../../config/db";
import { DocumentCategory } from "../schemas/DocumentCategory";

export { DocumentCategory };

DocumentCategory.init(
    {
        id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
        name: { type: DataTypes.STRING(150), allowNull: false, unique: true },
        slug: { type: DataTypes.STRING(150), allowNull: false, unique: true },
        description: { type: DataTypes.TEXT, allowNull: true },
        isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    {
        sequelize,
        modelName: "DocumentCategory",
        tableName: "document_categories",
        timestamps: true,
    },
);
