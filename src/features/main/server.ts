import "dotenv/config";
import "./models";
import app from "./app";
import { connectDatabase, disconnectDatabase } from "../config/db";

const port = Number(process.env.PORT ?? 3000);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be a valid port number between 1 and 65535");
}

const startServer = async (): Promise<void> => {
    await connectDatabase();

    const server = app.listen(port, () => {
        console.log(`Server running on port ${port}`);
    });

    const shutdown = (signal: string): void => {
        console.log(`${signal} received, shutting down`);
        server.close(() => {
            void disconnectDatabase().finally(() => process.exit(0));
        });
    };

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
};

startServer().catch((error: unknown) => {
    console.error("Failed to start server:", error);
    process.exit(1);
});
