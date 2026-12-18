import { DataTypes } from "sequelize";
import { sequelize } from "../../config/db";
import { ApplicantProfile } from "../schemas/ApplicantProfile";

export { ApplicantProfile };

ApplicantProfile.init(
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        userId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            unique: true,
            references: { model: "users", key: "id" },
            onDelete: "CASCADE",
        },
        firstName: { type: DataTypes.STRING(100), allowNull: true },
        lastName: { type: DataTypes.STRING(100), allowNull: true },
        dateOfBirth: { type: DataTypes.DATEONLY, allowNull: true },
        phoneNumber: { type: DataTypes.STRING(30), allowNull: true },
        addressLine1: { type: DataTypes.STRING(255), allowNull: true },
        addressLine2: { type: DataTypes.STRING(255), allowNull: true },
        city: { type: DataTypes.STRING(100), allowNull: true },
        state: { type: DataTypes.STRING(100), allowNull: true },
        postalCode: { type: DataTypes.STRING(30), allowNull: true },
        country: { type: DataTypes.STRING(100), allowNull: true },
    },
    {
        sequelize,
        modelName: "ApplicantProfile",
        tableName: "applicant_profiles",
        timestamps: true,
    },
);
