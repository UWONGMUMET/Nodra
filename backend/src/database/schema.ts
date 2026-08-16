import { 
    pgEnum,
    pgTable,
    uuid,
    text,
    bigint,
    varchar, 
    timestamp,
    index,
    integer,
    jsonb
} from "drizzle-orm/pg-core";

export const logFileStatus = pgEnum(
    "log_file_status",
    [
        "uploaded",
        "processing",
        "processed",
        "failed"
    ]
);

export const analysisStatus = pgEnum(
    "analysis_status",
    [
        "queued",
        "preprocessing",
        "parsing_templates",
        "detecting_anomalies",
        "completed",
        "failed"
    ]
);

export const logFiles = pgTable(
    "log_files",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        originalName: text("original_name").notNull(),
        storagePath: text("storage_path").notNull(),
        sizeBytes: bigint("size_bytes", {
            mode: "number"
        }).notNull(),
        sha256Hash: varchar("sha256", {
            length: 64
        }).notNull().unique(),  
        status: logFileStatus("status").default("uploaded").notNull(),
        createdAt: timestamp("created_at", {
            withTimezone: true,
        }).defaultNow().notNull(), 
    },
    (table) => [
        index("log_files_status_idx").on(table.status)
    ],
);

export const analyses = pgTable(
    "analyses",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        logFileId: uuid("log_file_id").notNull().references(
            () => logFiles.id, {
                onDelete: "cascade",
            }
        ),
        status: analysisStatus("status").default("queued").notNull(),
        totalLines: integer("total_lines"),
        anomalyCount: integer("anomaly_count"),
        result: jsonb("result").$type<Record<string, unknown>>(),
        errorMessage: text("error_message"),
        startedAt: timestamp("started_at", {
            withTimezone: true,
        }),
        completedAt: timestamp("completed_at", {
            withTimezone: true,
        }),
        createdAt: timestamp("created_at", {
            withTimezone: true,
        }).defaultNow().notNull(),
    },
    (table) => [
        index("analyses_log_file_id_idx").on(table.logFileId),
        index("analyses_status_idx").on(table.status),
    ]
);

export type LogFile = typeof logFiles.$inferSelect;
export type NewLogFile = typeof logFiles.$inferInsert;
export type AnalysisRow = typeof analyses.$inferSelect;
export type AnalysisStatus = AnalysisRow["status"];
export type LogFileStatus = LogFile["status"];