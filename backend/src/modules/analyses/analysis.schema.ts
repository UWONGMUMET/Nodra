import { t } from "elysia";

export const createAnalysisBodySchema = t.Object({
    logFileId: t.String({
        format: "uuid",
    }),
});

export const analysisIdParamsSchema = t.Object({
    id: t.String({
        format: "uuid",
    }),
});