import {
    $,
    escapeHtml
} from "../utils/dom.js";


/**
 * Renders the analysis summary for the active audio.
 *
 * @param {Object|null} analysis - Active analysis state object.
 */
export function renderAnalysisView(
    analysis
) {
    const container =
        $("#analysis-view");

    if (!container) {
        return;
    }

    if (!analysis) {
        container.innerHTML = "";
        return;
    }

    if (!analysis.document) {
        container.innerHTML = `
            <p>
                This audio has not been analyzed yet.
            </p>
        `;

        return;
    }

    const prosodyDocument =
        analysis.document;

    container.innerHTML = `
        <h2>Analysis</h2>

        <p>
            ${escapeHtml(
                prosodyDocument.transcription
            )}
        </p>

        <p>
            <strong>Language:</strong>
            ${escapeHtml(
                prosodyDocument.language ?? ""
            )}
        </p>

        <p>
            <strong>Token unit:</strong>
            ${escapeHtml(
                prosodyDocument.token_unit ?? ""
            )}
        </p>

        <p>
            <strong>Tokens:</strong>
            ${prosodyDocument.tokens?.length ?? 0}
        </p>

        <p>
            <strong>Gaps:</strong>
            ${prosodyDocument.gaps?.length ?? 0}
        </p>
    `;
} 