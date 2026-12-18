import { DataTypes } from "sequelize";
import { sequelize } from "../../config/db";
import { UserRole } from "../../common/userroles";
import { User } from "../schemas/User";

export { User };

User.init(
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        email: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true,
        },
        password: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        username: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        role: {
            type: DataTypes.ENUM(...Object.values(UserRole)),
            allowNull: false,
            defaultValue: UserRole.APPLICANT,
        },
    },
    {
        sequelize,
        modelName: "User",
        tableName: "users",
    },
);
