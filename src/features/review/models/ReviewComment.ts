import { DataTypes } from "sequelize";
import { sequelize } from "../../config/db";
import { CommentVisibility } from "../../common/commentvisibility";
import { ReviewComment } from "../schemas/ReviewComment";

export { ReviewComment };

ReviewComment.init(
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
        issueId: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: { model: "validation_issues", key: "id" },
            onDelete: "CASCADE",
        },
        body: { type: DataTypes.TEXT, allowNull: false },
        visibility: {
            type: DataTypes.ENUM(...Object.values(CommentVisibility)),
            allowNull: false,
            defaultValue: CommentVisibility.APPLICANT,
        },
        resolvedAt: { type: DataTypes.DATE, allowNull: true },
        createdAt: { type: DataTypes.DATE, allowNull: false },
    },
    {
        sequelize,
        modelName: "ReviewComment",
        tableName: "review_comments",
        timestamps: true,
        updatedAt: false,
        indexes: [{ fields: ["applicationId"] }, { fields: ["issueId"] }],
    },
);
