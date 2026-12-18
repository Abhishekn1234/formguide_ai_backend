import { Application } from "./Application";
import { User } from "../../auth/models/User";
import { ApplicationType } from "../../application-type/models/ApplicationType";

Application.belongsTo(User, {
    as: "applicant",
    foreignKey: "userId",
});

Application.belongsTo(ApplicationType, {
    as: "applicationType",
    foreignKey: "applicationTypeId",
});