import { app } from "./app";
import { config } from "./config";
import { closeDatabase } from "./database/client";
import { initializeLocalStorage } from "./storage/local-storage";

await initializeLocalStorage();

app.listen({
    port: config.port,
    hostname: "0.0.0.0",
});

console.log(
    `Nodra backend is running at http://localhost:${config.port}`,
);

let isShuttingDown = false;

const shutdown = async (
    signal: string,
): Promise<void> => {
    if (isShuttingDown) {
        return;
    }

    isShuttingDown = true;

    console.log(
        `Received ${signal}. Shutting down...`,
    );

    await app.stop();
    await closeDatabase();

    process.exit(0);
};

process.on(
    "SIGINT",
    () => void shutdown("SIGINT"),
);

process.on(
    "SIGTERM",
    () => void shutdown("SIGTERM"),
);
