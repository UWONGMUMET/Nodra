import { resolve } from "node:path";

const readRequiredEnvironment = (
    name: string
): string => {
    const value = Bun.env[name]?.trim();
    if(!value) {
        throw new Error(`Missing required environment variable: ${name}`);
    };
    return value;
};

export const config = {
    port: Number(readRequiredEnvironment("PORT")),
    databaseUrl: readRequiredEnvironment("DATABASE_URL"),
    storageRoot: resolve(readRequiredEnvironment("STORAGE_ROOT")),
    maxUploadBytes: Number(readRequiredEnvironment("MAX_UPLOAD_BYTES")),
    aiServiceUrl: readRequiredEnvironment("AI_SERVICE_URL")
} as const;