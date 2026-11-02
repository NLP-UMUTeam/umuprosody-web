import {
    $
} from "../utils/dom.js";

import {
    loadTemplate
} from "../utils/template.js";

import {
    bindAudioUpload
} from "../audio/audio-input.js";

import {
    bindRecorder
} from "../audio/recorder.js";

import {
    analyzeAudio
} from "../api.js";

import {
    getActiveAnalysis,
    updateAnalysis
} from "../state.js";

import {
    renderAnalysisTabs
} from "../components/analysis-tabs.js";

import {
    initializeAudioPlayer,
    renderActiveAudio,
    refreshAudioAnnotations
} from "./audio-player.js";

import * as overviewView
    from "../views/overview.js";

import * as prosodyView
    from "../views/prosody.js";

import * as timelineView
    from "../views/timeline.js";

import * as tokensView
    from "../views/tokens.js";

import * as speakersView
    from "../views/speakers.js";
	

import * as dataView
    from "../views/data.js";

import * as transcriptionView
    from "../views/transcription.js";
    

/**
 * Renders and initializes the main analysis workspace.
 */
export async function index() {
    const app =
        $("#app");

    const template =
        await loadTemplate(
            "templates/workspace.html"
        );

    app.innerHTML =
        template;

    initializeWorkspace();
}


/**
 * Initializes workspace components and event bindings.
 */
function initializeWorkspace() {
    bindAudioUpload({
        onAudioSelected:
            handleAudioSelected,
    });

    bindRecorder({
        onRecordingCreated:
            handleAudioSelected,
    });

    renderAnalysisTabs({
        onChange:
            handleActiveAnalysisChange,
    });

    initializeAudioPlayer();

    bindAnalyze();
    bindNavigation();
}


/**
 * Handles a newly uploaded or recorded audio.
 *
 * @param {Object} analysis - Newly created analysis.
 */
async function handleAudioSelected(
    analysis
) {
    renderAnalysisTabs({
        onChange:
            handleActiveAnalysisChange,
    });

    await renderActiveAudio(
        analysis
    );

    overviewView.render(
        analysis
    );
}


/**
 * Handles changes to the currently active analysis tab.
 *
 * @param {Object|null} analysis - Active analysis.
 */
async function handleActiveAnalysisChange(
    analysis
) {
    await renderActiveAudio(
        analysis
    );

    showAnalysisView(
        analysis?.view ?? "overview"
    );

    updateAnalyzeButton(
        analysis
    );
}


/**
 * Binds navigation between analysis views.
 */
function bindNavigation() {
    const navigation =
        $(".analysis-navigation");

    if (!navigation) {
        return;
    }

    navigation.addEventListener(
        "click",
        handleNavigation
    );
}


/**
 * Handles clicks on the internal analysis navigation.
 *
 * @param {MouseEvent} event - Click event.
 */
function handleNavigation(
    event
) {
    const button =
        event.target.closest(
            "[data-view]"
        );

    if (!button) {
        return;
    }

    const analysis =
        getActiveAnalysis();

    if (!analysis) {
        return;
    }

    updateAnalysis(
        analysis.id,
        {
            view: button.dataset.view,
        }
    );

    showAnalysisView(
        button.dataset.view
    );
}


/**
 * Displays the selected analysis sub-view.
 *
 * This is intentionally simple for now. Dedicated view
 * controllers will replace this switch as the UI grows.
 *
 * @param {string} view - Selected view name.
 */
function showAnalysisView(view) {
    const analysis =
        getActiveAnalysis();

    timelineView.cleanup?.();
    tokensView.cleanup?.();

    switch (view) {
        case "overview":
            overviewView.render(
                analysis
            );
            break;

        case "transcription":
            transcriptionView.render(
                analysis
            );
            break;

        case "prosody":
            prosodyView.render(
                analysis
            );
            break;

        case "timeline":
            timelineView.render(
                analysis
            );
            break;

        case "tokens":
            tokensView.render(
                analysis
            );
            break;

        case "data":
            dataView.render(
                analysis
            );
            break;

        case "speakers":
            speakersView.render(
                analysis
            );
            break;

        default:
            overviewView.render(
                analysis
            );
    }
}


/**
 * Binds the Analyze button.
 */
function bindAnalyze() {
    const button =
        $("#analyze-button");

    if (!button) {
        return;
    }

    button.addEventListener(
        "click",
        handleAnalyze
    );
}


/**
 * Runs UMUProsody analysis for the active audio.
 */
async function handleAnalyze() {
    const analysis =
        getActiveAnalysis();

    if (!analysis) {
        setStatus(
            "Please record or upload an audio file."
        );

        return;
    }

    if (
        analysis.status ===
        "analyzing"
    ) {
        return;
    }

    const transcriptionInput =
        $("#transcription");

    const transcription =
        transcriptionInput
            ?.value
            ?.trim() || null;

    const language =
        $("#analysis-language")?.value || "es";

    const pos =
        $("#pos-enabled")?.checked ?? false;

    const diarization =
        $("#diarization-enabled")?.checked ?? false;

    updateAnalysis(
        analysis.id,
        {
            status: "analyzing",
        }
    );

    refreshAnalysisTabs();

    setAnalyzeButtonState(
        true
    );

    setStatus(
        "Analyzing audio..."
    );

    try {
        const prosodyDocument =
            await analyzeAudio({
                audio: analysis.audio,
                filename: analysis.name,
                transcription,
                language,
                pos,
                diarization,
            });

        updateAnalysis(
            analysis.id,
            {
                status: "ready",
                document:
                    prosodyDocument,
            }
        );

        refreshAnalysisTabs();

        setStatus(
            "Analysis completed."
        );

        /*
         * Only update the visible result if this analysis
         * is still the active tab.
         */
        const activeAnalysis =
            getActiveAnalysis();

        if (
            activeAnalysis?.id ===
            analysis.id
        ) {
            refreshAudioAnnotations(
                activeAnalysis
            );

            showAnalysisView(
                activeAnalysis.view ??
                "overview"
            );
        }

    } catch (error) {
        console.error(
            "Analysis error:",
            error
        );

        updateAnalysis(
            analysis.id,
            {
                status: "error",
            }
        );

        refreshAnalysisTabs();

        setStatus(
            `Error: ${error.message}`
        );

    } finally {
        updateAnalyzeButton(
            getActiveAnalysis()
        );
    }
}


/**
 * Re-renders analysis tabs while preserving the change handler.
 */
function refreshAnalysisTabs() {
    renderAnalysisTabs({
        onChange:
            handleActiveAnalysisChange,
    });
}


/**
 * Updates the Analyze button according to analysis state.
 *
 * @param {Object|null} analysis - Active analysis.
 */
function updateAnalyzeButton(
    analysis
) {
    setAnalyzeButtonState(
        analysis?.status ===
        "analyzing"
    );
}


/**
 * Updates the Analyze button visual state.
 *
 * @param {boolean} analyzing - Whether analysis is running.
 */
function setAnalyzeButtonState(
    analyzing
) {
    const button =
        $("#analyze-button");

    if (!button) {
        return;
    }

    button.disabled =
        analyzing;

    button.textContent =
        analyzing
            ? "Analyzing..."
            : "Analyze";
}


/**
 * Displays a workspace status message.
 *
 * @param {string} message - Status message.
 */
function setStatus(
    message
) {
    const status =
        $("#recording-status");

    if (!status) {
        return;
    }

    status.textContent =
        message;
}