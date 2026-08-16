import { sql } from "drizzle-orm";
import { Elysia } from "elysia";

import { config } from "./config";
import { db } from "./database/client";
import { analysisRoutes } from "./modules/analyses/analysis.route";
import { logFileRoutes } from "./modules/log-files/log-file.route";
import { AppError } from "./utils/app-error";

const serviceName = "nodra-backend";
const multipartOverheadBytes = 1024 * 1024;

export const app = new Elysia({
    serve: {
        maxRequestBodySize:
            config.maxUploadBytes + multipartOverheadBytes,
    },
})
    .onError(({ code, error, status }) => {
        if (error instanceof AppError) {
            return status(error.statusCode, {
                error: {
                    code: error.code,
                    message: error.message,
                    details: error.details,
                },
            });
        }

        if (code === "VALIDATION") {
            return status(422, {
                error: {
                    code: "VALIDATION_ERROR",
                    message:
                        error.all[0]?.message ??
                        "Request validation failed",
                },
            });
        }

        if (code === "NOT_FOUND") {
            return status(404, {
                error: {
                    code: "ROUTE_NOT_FOUND",
                    message: "Route was not found",
                },
            });
        }

        console.error("Unexpected application error:", error);

        return status(500, {
            error: {
                code: "INTERNAL_SERVER_ERROR",
                message: "An unexpected error occurred",
            },
        });
    })
    .get("/health", async ({ status }) => {
        try {
            await db.execute(sql`select 1`);

            return {
                status: "ok",
                service: serviceName,
                database: "up",
            };
        } catch (error) {
            console.error("Database health check failed:", error);

            return status(503, {
                status: "error",
                service: serviceName,
                database: "down",
            });
        }
    })
    .use(logFileRoutes)
    .use(analysisRoutes);
