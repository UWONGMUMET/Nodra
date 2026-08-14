import { t } from "elysia";

export const uploadLogFileBodySchema = t.Object({
    file: t.File()
});

export const logFileIdParamsSchema = t.Object({
    id: t.String({
        format: "uuid"
    })
});