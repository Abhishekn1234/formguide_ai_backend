import "dotenv/config";
import cors from "cors";
import express from "express";
import * as swaggerUi from "swagger-ui-express";
import apiRouter from "./routes";
import { errorHandler, notFoundHandler } from "./middleware/errorhandler";
import { openApiDocument } from "../swagger-docs/openapi";

const app = express();

app.disable("x-powered-by");
app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: false, limit: "2mb" }));

app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok", uptime: process.uptime() });
});

app.get("/api-docs/openapi.json", (_req, res) => {
    res.status(200).json(openApiDocument);
});
app.use(
    "/api-docs",
    swaggerUi.serve,
    swaggerUi.setup(openApiDocument, { customSiteTitle: "FormGuardAI API" }),
);

app.use("/api", apiRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
