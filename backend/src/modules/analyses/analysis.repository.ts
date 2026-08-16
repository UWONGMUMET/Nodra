import { eq } from "drizzle-orm";
import { db } from "../../database/client";
import { analyses, type AnalysisRow, type AnalysisStatus } from "../../database/schema";

type AnalysisChanges = {
    status?: AnalysisStatus;
    totalLines?: number | null;
    anomalyCount?: number | null;
    result?: Record<string, unknown> | null;
    errorMessage?: string | null;
    startedAt?: Date | null;
    completedAt?: Date | null;
};

export const createAnalysis = async(logFileId: string): Promise<AnalysisRow> => {
    const [created] = await db.insert(analyses).values({
        logFileId,
        status: "queued"
    }).returning();
    if(!created) {
        throw new Error("Database didnt return the created analysis");
    }
    return created;
};

export const findAnalysisById = async(id: string): Promise<AnalysisRow | undefined> => {
    const [record] = await db.select().from(analyses).where(eq(analyses.id, id)).limit(1);
    return record;
};

export const updateAnalysisById = async(
    id: string,
    changes: AnalysisChanges
): Promise<AnalysisRow> => {
    const [updated] = await db.update(analyses).set(changes).where(eq(analyses.id, id)).returning();
    if(!updated) {
        throw new Error("Analysis disappeared during update")
    };
    return updated;
}