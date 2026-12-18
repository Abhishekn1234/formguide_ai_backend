import dotenv from "dotenv";
import { Sequelize } from "sequelize";

dotenv.config();

const getRequiredEnv = (name: string): string => {
    const value = process.env[name]?.trim();

    if (!value) {
        throw new Error(`Missing required environment variable: ${name}`);
    }

    return value;
};

const databasePort = Number(process.env.DATABASE_PORT ?? "5432");

if (!Number.isInteger(databasePort) || databasePort < 1 || databasePort > 65535) {
    throw new Error("DATABASE_PORT must be a valid port number");
}

export const sequelize = new Sequelize(
    getRequiredEnv("DATABASE_NAME"),
    getRequiredEnv("DATABASE_USER"),
    getRequiredEnv("DATABASE_PASS"),
    {
        host: getRequiredEnv("DATABASE_HOST"),
        port: databasePort,
        dialect: "postgres",
        logging: false,
    },
);

export const connectDatabase = async (): Promise<void> => {
    await sequelize.authenticate();
    await sequelize.sync();
    console.log("Database connection established successfully.");
};
