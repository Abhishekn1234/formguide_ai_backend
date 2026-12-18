import { AuditLog } from "./AuditLog";
import { User } from "../../auth/models/User";

AuditLog.belongsTo(User, {
    as: "actor",
    foreignKey: "actorId",
});
