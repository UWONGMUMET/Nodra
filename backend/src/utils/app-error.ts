export type AppErrorCode = 
    | "INVALID_FILE"
    | "FILE_TOO_LARGE"
    | "UNSUPPORTED_FILE_TYPE"
    | "DUPLICATE_FILE"
    | "LOG_FILE_NOT_FOUND"
    | "ANALYSIS_NOT_FOUND"
    | "ANALYSIS_FAILED"
    | "AI_SERVICE_UNAVAILABLE"
    | "UPLOAD_CONTENT_MISSING"
    | "UNSAFE_STORAGE_PATH";

export class AppError extends Error {
    constructor(
        public readonly statusCode: 
            400 | 404 | 409 | 413 | 415 | 500 | 502 | 503,
        public readonly code: AppErrorCode,
        message: string,
        public readonly details?: Record<string, unknown>
    ) {
        super(message);
        this.name = "AppError";
    }
};
