import {
    $,
    escapeHtml
} from "../utils/dom.js";


/**
 * Renders aligned tokens for an analysis.
 *
 * @param {Object|null} analysis - Active analysis.
 */
export function render(analysis) {
    const container =
        $("#analysis-view");

    if (!container) {
        return;
    }

    const tokens =
        analysis?.document?.tokens;

    if (!tokens) {
        container.innerHTML = `
            <p>
                No token data available.
            </p>
        `;

        return;
    }

    const tokenHtml =
        tokens
            .map(
                (token, index) => `
                    <button
                        type="button"
                        class="token"
                        data-token-index="${index}"
                    >
                        ${escapeHtml(
                            token.text
                        )}
                    </button>
                `
            )
            .join("");

    container.innerHTML = `
        <section class="analysis-tokens">
            <h2>Tokens</h2>

            <div class="token-list">
                ${tokenHtml}
            </div>

            <div
                id="token-details"
                class="token-details"
            ></div>
        </section>
    `;
}

/**
 * Cleans up resources owned by the tokens view.
 */
export function cleanup() {
    // Playback synchronization will be cleaned up here
    // once the tokens view subscribes to audio time updates.
}