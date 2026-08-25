const state = {
    analyses: [],
    activeAnalysisId: null,
    view: "overview",
};


export function createAnalysis({
    name,
    audio,
    audioUrl,
}) {
    const analysis = {
        id: crypto.randomUUID(),

        name,

        audio,
        audioUrl,

        document: null,

        status: "new",

        selectedToken: null,
        currentTime: 0,
    };

    state.analyses.push(analysis);

    state.activeAnalysisId =
        analysis.id;

    return analysis;
}


export function getAnalyses() {
    return state.analyses;
}


export function getActiveAnalysis() {
    return (
        state.analyses.find(
            analysis =>
                analysis.id ===
                state.activeAnalysisId
        ) || null
    );
}


export function setActiveAnalysis(id) {
    const exists = state.analyses.some(
        analysis =>
            analysis.id === id
    );

    if (!exists) {
        return false;
    }

    state.activeAnalysisId = id;

    return true;
}


export function updateAnalysis(
    id,
    changes
) {
    const analysis =
        state.analyses.find(
            item => item.id === id
        );

    if (!analysis) {
        return null;
    }

    Object.assign(
        analysis,
        changes
    );

    return analysis;
}


export function removeAnalysis(id) {
    const index =
        state.analyses.findIndex(
            analysis =>
                analysis.id === id
        );

    if (index === -1) {
        return false;
    }

    const [removed] =
        state.analyses.splice(
            index,
            1
        );

    if (removed.audioUrl) {
        URL.revokeObjectURL(
            removed.audioUrl
        );
    }

    if (
        state.activeAnalysisId === id
    ) {
        state.activeAnalysisId =
            state.analyses[0]?.id ??
            null;
    }

    return true;
}