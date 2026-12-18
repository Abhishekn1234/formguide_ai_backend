import { Notification } from "./Notification";
import { User } from "../../auth/models/User";

User.hasMany(Notification, {
    as: "notifications",
    foreignKey: "userId",
    onDelete: "CASCADE",
});
Notification.belongsTo(User, {
    as: "user",
    foreignKey: "userId",
});
