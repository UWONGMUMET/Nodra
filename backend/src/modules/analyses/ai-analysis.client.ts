import { config } from "../../config";
import { AppError } from "../../utils/app-error";

const logLevels = [
    "TRACE",
    "DEBUG",
    "INFO",
    "WARN",
    "ERROR",
    "FATAL",
    "UNKNOWN"
] as const;

type LogLevel = typeof logLevels[number];

type AiAnomalyEvent = {
    lineNumber: number;
    timestamp: string | null;
    level: LogLevel;
    service: string | null;
    message: string;
};

export type AiAnalysisResult = {
    totalLines: number;
    blankLines: number;
    parsedLines: number;
    unparsedLines: number;
    levelCounts: Record<LogLevel, number>;
    anomalyCount: number;
    anomaliesTruncated: boolean;
    anomalies: AiAnomalyEvent[];
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object"
    && value !== null
    && !Array.isArray(value);

const parseAnalysisResult = (value: unknown): AiAnalysisResult => {
    if(
        !isRecord(value)
        || typeof value.total_lines !== "number"
        || typeof value.blank_lines !== "number"
        || typeof value.parsed_lines !== "number"
        || typeof value.unparsed_lines !== "number"
        || !isRecord(value.level_counts)
        || typeof value.anomaly_count !== "number"
        || typeof value.anomalies_truncated !== "boolean"
        || !Array.isArray(value.anomalies)
    ) {
        throw new AppError(
            502,
            "ANALYSIS_FAILED",
            "AI service returned an invalid response"
        );
    }

    const anomalies = value.anomalies.map((anomaly): AiAnomalyEvent => {
        if(
            !isRecord(anomaly)
            || typeof anomaly.line_number !== "number"
            || (
                anomaly.timestamp !== null
                && typeof anomaly.timestamp !== "string"
            )
            || typeof anomaly.level !== "string"
            || !logLevels.includes(anomaly.level as LogLevel)
            || (
                anomaly.service !== null
                && typeof anomaly.service !== "string"
            )
            || typeof anomaly.message !== "string"
        ) {
            throw new AppError(
                502,
                "ANALYSIS_FAILED",
                "AI service returned an invalid anomaly"
            );
        }

        return {
            lineNumber: anomaly.line_number,
            timestamp: anomaly.timestamp,
            level: anomaly.level as LogLevel,
            service: anomaly.service,
            message: anomaly.message,
        };
    });

    return {
        totalLines: value.total_lines,
        blankLines: value.blank_lines,
        parsedLines: value.parsed_lines,
        unparsedLines: value.unparsed_lines,
        levelCounts: value.level_counts as Record<LogLevel, number>,
        anomalyCount: value.anomaly_count,
        anomaliesTruncated: value.anomalies_truncated,
        anomalies,
    };
};

export const requestLogAnalysis = async(
    absolutePath: string,
    originalName: string
): Promise<AiAnalysisResult> => {
    const file = Bun.file(absolutePath);
    const formData = new FormData();

    formData.append("file", file, originalName);

    let response: Response;

    try {
        response = await fetch(
            new URL("/analysis", config.aiServiceUrl),
            {
                method: "POST",
                body: formData,
                signal: AbortSignal.timeout(30_000),
            }
        );
    } catch {
        throw new AppError(
            503,
            "AI_SERVICE_UNAVAILABLE",
            "AI service is unavailable"
        );
    }

    if(!response.ok) {
        const message = (await response.text()).slice(0, 500);

        throw new AppError(
            502,
            "ANALYSIS_FAILED",
            "AI service could not "
            + "analyze the log",
            {
                aiStatus: response.status,
                aiMessage: message,
            }
        );
    }

    let payload: unknown;

    try {
        payload = await response.json();
    } catch {
        throw new AppError(
            502,
            "ANALYSIS_FAILED",
            "AI service returned "
            + "invalid JSON"
        );
    }

    return parseAnalysisResult(payload);
};
