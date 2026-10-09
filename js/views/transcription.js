import {
    $
} from "../utils/dom.js";

import {
    loadTemplate
} from "../utils/template.js";

import {
    renderTranscriptionCues
} from "../components/transcription-cues.js";


/**
 * Renders the transcription view for the active analysis.
 *
 * @param {Object|null} analysis - Active analysis.
 */
export async function render(analysis) {
    const container =
        $("#analysis-view");

    if (!container) {
        return;
    }

    if (!analysis?.document) {
        container.textContent =
            "No analysis available.";

        return;
    }

    const template =
        await loadTemplate(
            "templates/transcription.html"
        );

    container.innerHTML =
        template;

    renderTranscriptionCues(
        $("#transcription-cues"),
        analysis.document
    );
}