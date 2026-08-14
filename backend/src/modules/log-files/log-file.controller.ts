import {
    getLogFileById,
    uploadLogFile,
} from "./log-file.service";

export const uploadLogFileController = async (
    file: File,
) => {
    const logFile = await uploadLogFile(file);

    return {
        statusCode: 201 as const,
        body: logFile,
    };
};

export const getLogFileController = async (
    id: string,
) => {
    const logFile = await getLogFileById(id);

    return {
        statusCode: 200 as const,
        body: logFile,
    };
};
