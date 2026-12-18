import { User } from "./User";
import { RefreshToken } from "./RefreshToken";
import { ApplicantProfile } from "../../applicant-profile/models/ApplicantProfile";
import { Application } from "../../application/models/Application";

User.hasOne(ApplicantProfile, {
    as: "profile",
    foreignKey: "userId",
    onDelete: "CASCADE",
});

User.hasMany(Application, {
    as: "applications",
    foreignKey: "userId",
    onDelete: "CASCADE",
});

User.hasMany(RefreshToken, {
    as: "refreshTokens",
    foreignKey: "userId",
    onDelete: "CASCADE",
});

RefreshToken.belongsTo(User, {
    as: "user",
    foreignKey: "userId",
});
