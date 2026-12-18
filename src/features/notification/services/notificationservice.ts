import { Op, type WhereOptions } from "sequelize";
import { Notification } from "../models/Notification";
import { User } from "../../auth/models/User";
import { AppError } from "../../common/errors";
import type { NotificationInput, RoleNotificationInput } from "../dto/notification";

export class NotificationService {
    async notify(input: NotificationInput): Promise<void> {
        try {
            await Notification.create({
                userId: input.userId,
                type: input.type,
                title: input.title,
                body: input.body,
                entityType: input.entityType ?? null,
                entityId:
                    input.entityId === undefined || input.entityId === null
                        ? null
                        : String(input.entityId),
                readAt: null,
            });
        } catch (error) {
            console.warn(
                "Notification could not be created:",
                error instanceof Error ? error.message : error,
            );
        }
    }

    async notifyRole(input: RoleNotificationInput): Promise<void> {
        try {
            const recipients = await User.findAll({
                where: { role: input.role } as WhereOptions,
                attributes: ["id"],
            });

            await Promise.all(
                recipients.map((recipient) =>
                    this.notify({
                        userId: recipient.id,
                        type: input.type,
                        title: input.title,
                        body: input.body,
                        entityType: input.entityType ?? null,
                        entityId: input.entityId ?? null,
                    }),
                ),
            );
        } catch (error) {
            console.warn(
                "Role notification could not be created:",
                error instanceof Error ? error.message : error,
            );
        }
    }

    async listForUser(
        userId: number,
        options: { unreadOnly: boolean; limit: number; offset: number },
    ): Promise<{ rows: Notification[]; count: number; unread: number }> {
        const where: Record<string, unknown> = { userId };
        if (options.unreadOnly) {
            where.readAt = { [Op.is]: null };
        }

        const [rows, count, unread] = await Promise.all([
            Notification.findAll({
                where: where as WhereOptions,
                order: [["createdAt", "DESC"]],
                limit: options.limit,
                offset: options.offset,
            }),
            Notification.count({ where: where as WhereOptions }),
            Notification.count({ where: { userId, readAt: { [Op.is]: null } } as WhereOptions }),
        ]);

        return { rows, count, unread };
    }

    async markRead(userId: number, notificationId: number): Promise<Notification> {
        const notification = await Notification.findOne({
            where: { id: notificationId, userId } as WhereOptions,
        });
        if (!notification) {
            throw AppError.notFound("Notification not found");
        }
        if (!notification.readAt) {
            notification.readAt = new Date();
            await notification.save();
        }
        return notification;
    }

    async markAllRead(userId: number): Promise<number> {
        const [updated] = await Notification.update(
            { readAt: new Date() },
            { where: { userId, readAt: { [Op.is]: null } } as WhereOptions },
        );
        return updated;
    }
}

export const notificationService = new NotificationService();
