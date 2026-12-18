import type { ErrorRequestHandler, RequestHandler } from "express";
import {
    ForeignKeyConstraintError,
    UniqueConstraintError,
    ValidationError as SequelizeValidationError,
} from "sequelize";
import { AppError } from "../../common/errors";
import { isProduction } from "../../config/env";

interface ErrorBody {
    error: {
        code: string;
        message: string;
        details?: unknown;
    };
}

export const notFoundHandler: RequestHandler = (req, res) => {
    const body: ErrorBody = {
        error: {
            code: "not_found",
            message: `Route ${req.method} ${req.originalUrl} does not exist`,
        },
    };
    res.status(404).json(body);
};

const fromSequelizeError = (error: unknown): { statusCode: number; code: string; message: string; details?: unknown } | null => {
    if (error instanceof UniqueConstraintError) {
        return {
            statusCode: 409,
            code: "conflict",
            message: "A record with these unique values already exists",
            details: error.errors.map((item) => ({ field: item.path, message: item.message })),
        };
    }

    if (error instanceof ForeignKeyConstraintError) {
        return {
            statusCode: 409,
            code: "conflict",
            message: "This record is referenced by other data and cannot be changed",
        };
    }

    if (error instanceof SequelizeValidationError) {
        return {
            statusCode: 400,
            code: "bad_request",
            message: "One or more values are invalid",
            details: error.errors.map((item) => ({ field: item.path, message: item.message })),
        };
    }

    return null;
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
    if (res.headersSent) {
        return;
    }

    if (error instanceof AppError) {
        const body: ErrorBody = {
            error: {
                code: error.code,
                message: error.message,
                ...(error.details === undefined ? {} : { details: error.details }),
            },
        };
        res.status(error.statusCode).json(body);
        return;
    }

    const sequelizeError = fromSequelizeError(error);
    if (sequelizeError) {
        const body: ErrorBody = {
            error: {
                code: sequelizeError.code,
                message: sequelizeError.message,
                ...(sequelizeError.details === undefined ? {} : { details: sequelizeError.details }),
            },
        };
        res.status(sequelizeError.statusCode).json(body);
        return;
    }

    if (error instanceof Error && error.name === "MulterError") {
        res.status(400).json({
            error: { code: "upload_rejected", message: error.message },
        });
        return;
    }

    const message =
        error instanceof Error ? error.message : "Unexpected error while processing the request";
    console.error("Unhandled request error:", error);

    const body: ErrorBody = {
        error: {
            code: "internal_error",
            message: isProduction() ? "Something went wrong while processing the request" : message,
        },
    };
    res.status(500).json(body);
};
