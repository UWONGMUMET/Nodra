import type { AnalysisRow } from "../../database/schema";
import { getUploadAbsolutePath } from "../../storage/local-storage";
import { AppError } from "../../utils/app-error";
import { findLogFileById, updateLogFileStatus } from "../log-files/log-file.repository";
import { requestLogAnalysis } from "./ai-analysis.client";
import { createAnalysis, findAnalysisById, updateAnalysisById } from "./analysis.repository";

const toAnalysisResponse = (record: AnalysisRow) => ({
    id: record.id,
    logFileId: record.logFileId,
    status: record.status,
    totalLines: record.totalLines ?? null,
    anomalyCount: record.anomalyCount ?? null,
    result: record.result ?? null,
    errorMessage: record.errorMessage ?? null,
    startedAt: record.startedAt?.toISOString() ?? null,
    completedAt: record.completedAt?.toISOString() ?? null,
    createdAt: record.createdAt.toISOString(),
});

export const createAndRunAnalysis = async(logFileId: string) => {
    const logFile = await findLogFileById(logFileId);
    if(!logFile) {
        throw new AppError(
            404,
            "LOG_FILE_NOT_FOUND",
            "Log file was not found"
        );
    }
    const analysis = await createAnalysis(logFileId);
    try {
        await updateAnalysisById(
            analysis.id, 
            {
                status: "preprocessing",
                startedAt: new Date(),
                errorMessage: null,
            }
        );
        await updateLogFileStatus(
            logFileId,
            "processing"
        );

        const absolutePath = getUploadAbsolutePath(logFile.storagePath);
        const storedFile = Bun.file(absolutePath);
        if(!await storedFile.exists()) {
            throw new AppError(
                500,
                "UPLOAD_CONTENT_MISSING",
                "Uploaded log content is missing from storage"
            );
        };

        await updateAnalysisById(
            analysis.id,
            {
                status: "detecting_anomalies",
            }
        );

        const result = await requestLogAnalysis(absolutePath, logFile.originalName);
        const completed = await updateAnalysisById(
            analysis.id,
            {
                status: "completed",
                totalLines: result.totalLines,
                anomalyCount: result.anomalyCount,
                result: result as unknown as Record<string,unknown>,
                completedAt: new Date(),
                errorMessage: null,
            }
        );
        await updateLogFileStatus(logFileId, "processed");
        return toAnalysisResponse(completed);
    } catch (error) {
        const safeMessage = error instanceof AppError ? error.message : "Analysis execution failed";
        await Promise.allSettled([
            updateAnalysisById(
                analysis.id,
                {
                    status: "failed",
                    errorMessage: safeMessage,
                    completedAt: new Date(),
                }
            ),
            updateLogFileStatus(
                logFileId,
                "failed"
            )
        ]);
        if (error instanceof AppError) {
            throw new AppError(
                error.statusCode,
                error.code,
                error.message,
                {
                    ...(error.details ?? {}),
                    analysisId: analysis.id,
                }
            );
        }
        
        throw new AppError(
            500,
            "ANALYSIS_FAILED",
            "Analysis execution failed",
            {
                analysisId:
                analysis.id,
            }
        );
    }
}

export const getAnalysisById = async(id: string) => {
    const analysis = await findAnalysisById(id);
    if(!analysis) {
        throw new AppError(
            404,
            "ANALYSIS_NOT_FOUND",
            "Analysis was not found"
        )
    }
    return toAnalysisResponse(analysis);
};