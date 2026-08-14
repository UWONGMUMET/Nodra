import { SQL } from "bun";
import { drizzle } from "drizzle-orm/bun-sql";
import { config } from "../config";
import * as schema from "./schema";

export const databaseClient = new SQL(config.databaseUrl);

export const db = drizzle({
    client: databaseClient,
    schema: schema
});

export const closeDatabase = async (): Promise<void> => {
    await databaseClient.close();
};