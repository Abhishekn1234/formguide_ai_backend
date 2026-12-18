import { DataTypes } from "sequelize";
import { sequelize } from "../../config/db";
import { ReviewDecision } from "../../common/reviewdecision";
import { Review } from "../schemas/Review";

export { Review };

Review.init(
    {
        id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
        applicationId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: "applications", key: "id" },
            onDelete: "CASCADE",
        },
        reviewerId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: "users", key: "id" },
            onDelete: "RESTRICT",
        },
        decision: { type: DataTypes.ENUM(...Object.values(ReviewDecision)), allowNull: false },
        summary: { type: DataTypes.TEXT, allowNull: true },
        createdAt: { type: DataTypes.DATE, allowNull: false },
    },
    {
        sequelize,
        modelName: "Review",
        tableName: "reviews",
        timestamps: true,
        updatedAt: false,
        indexes: [{ fields: ["applicationId"] }, { fields: ["reviewerId"] }],
    },
);
