import { ApplicantProfile } from "./ApplicantProfile";
import { User } from "../../auth/models/User";

ApplicantProfile.belongsTo(User, {
    as: "user",
    foreignKey: "userId",
});
