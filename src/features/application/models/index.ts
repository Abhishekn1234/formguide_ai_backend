import { Application } from "./Application";
import { ApplicationStatusHistory } from "./ApplicationStatusHistory";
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

Application.hasMany(ApplicationStatusHistory, {
    as: "statusHistory",
    foreignKey: "applicationId",
    onDelete: "CASCADE",
});
ApplicationStatusHistory.belongsTo(Application, {
    as: "application",
    foreignKey: "applicationId",
});

User.hasMany(ApplicationStatusHistory, {
    as: "statusChanges",
    foreignKey: "actorId",
    onDelete: "SET NULL",
});
ApplicationStatusHistory.belongsTo(User, {
    as: "actor",
    foreignKey: "actorId",
});
