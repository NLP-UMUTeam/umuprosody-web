import {
    $,
    escapeHtml
} from "../utils/dom.js";


/**
 * Renders raw ProsodyDocument data.
 *
 * @param {Object|null} analysis - Active analysis.
 */
export function render(analysis) {
    const container =
        $("#analysis-view");

    if (!container) {
        return;
    }

    if (
        !analysis ||
        !analysis.document
    ) {
        container.innerHTML = `
            <p>
                No analysis data available.
            </p>
        `;

        return;
    }

    const json =
        JSON.stringify(
            analysis.document,
            null,
            2
        );

    container.innerHTML = `
        <section class="analysis-data">
            <h2>Data</h2>

            <pre><code>${escapeHtml(
                json
            )}</code></pre>
        </section>
    `;
}