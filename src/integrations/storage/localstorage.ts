import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { uploadDirectory } from "../../features/config/env";
import { AppError } from "../../features/common/errors";

export interface StoredFile {
    storageKey: string;
    absolutePath: string;
    sizeBytes: number;
}

const safeFileName = (originalName: string): string => {
    const base = path.basename(originalName).replace(/[^A-Za-z0-9._-]+/g, "_");
    const trimmed = base.slice(-80);
    return trimmed.length > 0 ? trimmed : "document";
};

export class LocalStorage {
    readonly name = "local-disk";

    private root(): string {
        return uploadDirectory();
    }

    private absoluteFor(storageKey: string): string {
        const root = this.root();
        const absolute = path.resolve(root, storageKey);

        if (absolute !== root && !absolute.startsWith(`${root}${path.sep}`)) {
            throw AppError.badRequest("Invalid storage key");
        }
        return absolute;
    }

    async save(buffer: Buffer, originalName: string): Promise<StoredFile> {
        const now = new Date();
        const folder = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
        const storageKey = `${folder}/${randomUUID()}-${safeFileName(originalName)}`;
        const absolutePath = this.absoluteFor(storageKey);

        await mkdir(path.dirname(absolutePath), { recursive: true });
        await writeFile(absolutePath, buffer);

        return { storageKey, absolutePath, sizeBytes: buffer.byteLength };
    }

    async read(storageKey: string): Promise<Buffer> {
        try {
            return await readFile(this.absoluteFor(storageKey));
        } catch {
            throw AppError.notFound("The stored file could not be found");
        }
    }

    async remove(storageKey: string): Promise<void> {
        try {
            await rm(this.absoluteFor(storageKey), { force: true });
        } catch {
        }
    }

    absolutePathFor(storageKey: string): string {
        return this.absoluteFor(storageKey);
    }
}

export const localStorage = new LocalStorage();
