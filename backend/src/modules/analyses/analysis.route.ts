import { Elysia } from "elysia";

import { createAnalysisController, getAnalysisController } from "./analysis.controller";
import { analysisIdParamsSchema, createAnalysisBodySchema } from "./analysis.schema";

export const analysisRoutes = new Elysia({
    prefix: "/api/analyses",
})
    .post(
        "/",
        async ({ body, status }) => {
            const response =
                await createAnalysisController(
                    body.logFileId,
                );

            return status(
                response.statusCode,
                response.body,
            );
        },
        {
            body: createAnalysisBodySchema,
        },
    )
    .get(
        "/:id",
        async ({ params, status }) => {
            const response =
                await getAnalysisController(
                    params.id,
                );

            return status(
                response.statusCode,
                response.body,
            );
        },
        {
            params: analysisIdParamsSchema,
        },
    );