import { User } from "./User";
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
