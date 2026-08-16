import { eq } from "drizzle-orm";
import { db } from "../../database/client";
import { logFiles, type LogFile, type NewLogFile, type LogFileStatus } from "../../database/schema";

export const createLogFile = async (
    values: NewLogFile
): Promise<LogFile> => {
    const [created] = await db.insert(logFiles).values(values).returning();
    if (!created) {
        throw new Error("Failed to create log file");
    }
    return created;
};

export const findLogFileById = async (
    id: string
): Promise<LogFile | undefined> => {
    const [record] = await db.select().from(logFiles).where(eq(logFiles.id, id));
    return record;
};

export const findLogFileByHash = async (
    sha256: string
): Promise<LogFile | undefined> => {
    const [record] = await db.select().from(logFiles).where(eq(logFiles.sha256Hash, sha256));
    return record;
};

export const updateLogFileStatus = async (
    id: string,
    status: LogFileStatus
): Promise<void> => {
    const [updated] = await db.update(logFiles).set({
        status
    }).where(eq(logFiles.id, id)).returning({
        id: logFiles.id
    });
    if(!updated) {
        throw new Error("Log file disappeared during status update")
    };
};