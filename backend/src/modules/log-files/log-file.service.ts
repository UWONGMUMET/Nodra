import { extname } from "node:path";

import { config } from "../../config";
import type { LogFile } from "../../database/schema";
import {
    deleteUpload,
    saveUpload
} from "../../storage/local-storage";
import { AppError } from "../../utils/app-error";
import { 
    createLogFile,
    findLogFileByHash,
    findLogFileById
} from "./log-file.repository";

type AllowedExtension = ".log" | ".txt";

const allowedExtensions = new Set<AllowedExtension>([".log", ".txt"]);
const isAllowedExtension = (extension: string): extension is AllowedExtension => {
    return allowedExtensions.has(extension as AllowedExtension);
};

const toLogFileResponse = (record: LogFile) => ({
    id: record.id,
    originalName: record.originalName,
    sizeBytes: record.sizeBytes,
    sha256: record.sha256Hash,
    status: record.status,
    createdAt: record.createdAt.toISOString(),
});

const sanitizeOriginalName = (unsafeName: string): string => {
    const normalized = unsafeName.replaceAll("\\", "/");
    const fileName = normalized.split("/").at(-1)?.trim() ?? "";
    if(fileName.length === 0 || fileName.length > 255) {
        throw new AppError(
            400,
            "INVALID_FILE",
            "Invalid file name",
        );
    }
    return fileName;
};

const isPostgresUniqueViolation = (error: unknown): boolean => {
    return typeof error === "object" && error !== null && "code" in error && (error as Record<string, unknown>).code === "23505";
};

export const uploadLogFile = async (
    file: File
) => {
    const originalName = sanitizeOriginalName(file.name);
    const extension = extname(originalName).toLowerCase();
    if(!isAllowedExtension(extension)) {
        throw new AppError(
            415,
            "UNSUPPORTED_FILE_TYPE",
            `Unsupported file type: ${extension}`,
        );
    }

    if(file.size === 0) {
        throw new AppError(
            400,
            "INVALID_FILE",
            "File is empty",
        );
    }

    if (file.size > config.maxUploadBytes) {
        throw new AppError(
            413,
            "FILE_TOO_LARGE",
            `File size exceeds the maximum allowed size of ${config.maxUploadBytes} bytes`,
        );
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const beginningOfFile = bytes.slice(0, 4096);
    if (beginningOfFile.includes(0)) {
        throw new AppError(
            400,
            "INVALID_FILE",
            "File contains null bytes, which is not allowed",
        );
    }

    const sha256 = new Bun.CryptoHasher("sha256")
        .update(bytes)
        .digest("hex");

    const duplicate = await findLogFileByHash(sha256);
    if(duplicate) {
        throw new AppError(
            409,
            "DUPLICATE_FILE",
            "A file with the same content already exists",
            {
                existingLogFileId: duplicate.id,
            },
        );
    }

    const storagePath = await saveUpload(bytes, extension);

    try {
        const logFile = await createLogFile({
            originalName,
            sizeBytes: file.size,
            sha256Hash: sha256,
            storagePath,
        });

        return toLogFileResponse(logFile);
    } catch (error) {
        await deleteUpload(storagePath);

        if(isPostgresUniqueViolation(error)) {
            const existing = await findLogFileByHash(sha256);

            throw new AppError(
                409,
                "DUPLICATE_FILE",
                "A file with the same content already exists",
                {
                    existingLogFileId: existing?.id,
                },
            );
        }

        throw error;
    }
};

export const getLogFileById = async (
    id: string
) => {
    const record = await findLogFileById(id);
    if(!record) {
        throw new AppError(
            404,
            "LOG_FILE_NOT_FOUND",
            `Log file with ID ${id} not found`,
        );
    }
    return toLogFileResponse(record);
};