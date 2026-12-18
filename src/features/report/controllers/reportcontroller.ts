import type { Request, Response } from "express";
import { reportService } from "../services/reportservice";

const parseDate = (value: unknown, fallback: Date): Date => {
    if (typeof value !== "string") return fallback;
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? fallback : parsed;
};

export class ReportController {
    async summary(req: Request, res: Response): Promise<void> {
        const to = parseDate(req.query.to, new Date());
        const from = parseDate(
            req.query.from,
            new Date(to.getTime() - 30 * 24 * 60 * 60 * 1000),
        );

        if (from > to) {
            res.status(400).json({ message: "from must be earlier than to" });
            return;
        }

        const summary = await reportService.summary(from, to);
        res.status(200).json({ summary });
    }
}

export const reportController = new ReportController();
