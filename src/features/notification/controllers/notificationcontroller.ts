import type { Request, Response } from "express";
import { notificationService } from "../services/notificationservice";
import { parseBooleanFlag, parsePagination } from "../../common/validation/parsepagination";
import { parsePositiveId } from "../../common/validation/parsepositiveid";
import { getAuthenticatedUser as currentUser } from "../../common/http";

export class NotificationController {
    async list(req: Request, res: Response): Promise<void> {
        const page = parsePagination(req.query as Record<string, unknown>, 50);
        const result = await notificationService.listForUser(currentUser(res).id, {
            unreadOnly: parseBooleanFlag(req.query.unreadOnly, false),
            limit: page.limit,
            offset: page.offset,
        });

        res.status(200).json({
            notifications: result.rows,
            total: result.count,
            unread: result.unread,
            limit: page.limit,
            offset: page.offset,
        });
    }

    async markRead(req: Request, res: Response): Promise<void> {
        const notificationId = parsePositiveId(req.params.notificationId);
        if (!notificationId) {
            res.status(400).json({ message: "Invalid notification id" });
            return;
        }

        const notification = await notificationService.markRead(
            currentUser(res).id,
            notificationId,
        );
        res.status(200).json({ notification });
    }

    async markAllRead(_req: Request, res: Response): Promise<void> {
        const updated = await notificationService.markAllRead(currentUser(res).id);
        res.status(200).json({ updated });
    }
}

export const notificationController = new NotificationController();
