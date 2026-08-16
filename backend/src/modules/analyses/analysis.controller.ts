import { createAndRunAnalysis, getAnalysisById} from "./analysis.service";

export const createAnalysisController = async (
    logFileId: string,
) => {
    const analysis = await createAndRunAnalysis(
        logFileId,
    );

    return {
        statusCode: 201 as const,
        body: analysis,
    };
};

export const getAnalysisController = async (
    id: string,
) => {
    const analysis = await getAnalysisById(id);

    return {
        statusCode: 200 as const,
        body: analysis,
    };
};