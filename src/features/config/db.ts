import dotenv from "dotenv";
import { Sequelize, type Model, type ModelStatic } from "sequelize";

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

const syncModelsInDependencyOrder = async (alter: boolean): Promise<void> => {
    const models = Object.values(sequelize.models) as Array<ModelStatic<Model>>;
    const byTableName = new Map(models.map((model) => [model.tableName, model]));
    const dependencies = new Map<string, Set<string>>();

    for (const model of models) {
        const required = new Set<string>();

        for (const attribute of Object.values(model.getAttributes())) {
            const reference = (
                attribute as { references?: { model?: string | ModelStatic<Model> } }
            ).references;
            if (!reference?.model) continue;

            const target =
                typeof reference.model === "string"
                    ? byTableName.get(reference.model)
                    : reference.model;

            if (target && target.tableName !== model.tableName) {
                required.add(target.tableName);
            }
        }

        dependencies.set(model.tableName, required);
    }

    const ordered: Array<ModelStatic<Model>> = [];
    const resolved = new Set<string>();
    const inProgress = new Set<string>();

    const visit = (model: ModelStatic<Model>): void => {
        const name = model.tableName;
        if (resolved.has(name)) return;
        if (inProgress.has(name)) return;

        inProgress.add(name);
        for (const dependency of dependencies.get(name) ?? []) {
            const target = byTableName.get(dependency);
            if (target) visit(target);
        }
        inProgress.delete(name);
        resolved.add(name);
        ordered.push(model);
    };

    for (const model of models) visit(model);

    for (const model of ordered) {
        await model.sync(alter ? { alter: true } : {});
    }
};

const ensureUserEmailIndex = async (): Promise<void> => {
    const queryInterface = sequelize.getQueryInterface();
    const indexes = (await queryInterface.showIndex("users")) as unknown as Array<{
        unique?: boolean;
        fields?: Array<{ attribute?: string } | string>;
    }>;

    const hasUniqueEmail = indexes.some((index) => {
        const fields = (index.fields ?? []) as Array<{ attribute?: string } | string>;
        const touchesEmail = fields.some((field) =>
            typeof field === "string" ? field === "email" : field.attribute === "email",
        );
        return index.unique === true && touchesEmail;
    });

    if (hasUniqueEmail) return;

    try {
        await queryInterface.addIndex("users", {
            name: "users_email_unique",
            fields: ["email"],
            unique: true,
        });
    } catch (error) {
        console.warn(
            "Could not add unique index on users.email:",
            error instanceof Error ? error.message : error,
        );
    }
};

export const connectDatabase = async (): Promise<void> => {
    await sequelize.authenticate();

    const shouldAlter =
        process.env.NODE_ENV !== "production" && process.env.DB_SYNC_ALTER === "true";

    await syncModelsInDependencyOrder(shouldAlter);
    await ensureUserEmailIndex();

    console.log("Database connection established successfully.");
};

export const disconnectDatabase = async (): Promise<void> => {
    await sequelize.close();
};
