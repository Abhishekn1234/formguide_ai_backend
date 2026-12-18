import type { NotificationType } from "../../common/notificationtype";
import type { UserRole } from "../../common/userroles";

export interface NotificationInput {
    userId: number;
    type: NotificationType;
    title: string;
    body: string;
    entityType?: string | null;
    entityId?: string | number | null;
}

export interface RoleNotificationInput {
    role: UserRole;
    type: NotificationType;
    title: string;
    body: string;
    entityType?: string | null;
    entityId?: string | number | null;
}
