import { Elysia } from "elysia";

import {
    getLogFileController,
    uploadLogFileController,
} from "./log-file.controller";
import {
    logFileIdParamsSchema,
    uploadLogFileBodySchema,
} from "./log-file.schema";

export const logFileRoutes = new Elysia({
    prefix: "/api/log-files",
})
    .post(
        "/",
        async ({ body, status }) => {
            const response = await uploadLogFileController(
                body.file,
            );

            return status(
                response.statusCode,
                response.body,
            );
        },
        {
            body: uploadLogFileBodySchema,
        },
    )
    .get(
        "/:id",
        async ({ params, status }) => {
            const response = await getLogFileController(
                params.id,
            );

            return status(
                response.statusCode,
                response.body,
            );
        },
        {
            params: logFileIdParamsSchema,
        },
    );
