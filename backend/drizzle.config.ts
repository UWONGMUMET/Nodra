import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config({
    path: "../.env",
})

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
    throw new Error("Missing required environment variable: DATABASE_URL");
}

export default defineConfig({
    dialect: "postgresql",
    schema: "./src/database/schema.ts",
    out: "./drizzle",
    dbCredentials: {
        url: databaseUrl,
    },
});