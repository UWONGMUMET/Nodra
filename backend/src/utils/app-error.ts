export type AppErrorCode = 
    | "INVALID_FILE" 
    | "FILE_TOO_LARGE"
    | "UNSUPPORTED_FILE_TYPE"
    | "DUPLICATE_FILE"
    | "LOG_FILE_NOT_FOUND"
    | "UNSAFE_STORAGE_PATH"

export class AppError extends Error {
    constructor(
        public readonly statusCode: 
            400 | 404 | 409 | 413 | 415 | 500,
        public readonly code: AppErrorCode,
        message: string,
        public readonly details?: Record<string, unknown>
    ) {
        super(message);
        this.name = "AppError";
    }
};