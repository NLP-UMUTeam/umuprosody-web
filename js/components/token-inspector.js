import {
    $,
    escapeHtml
} from "../utils/dom.js";


/**
 * Renders detailed information for a selected prosodic token.
 *
 * @param {Object|null} token - Selected token.
 */
export function renderTokenInspector(token) {
    const container =
        $("#token-details");

    if (!container) {
        return;
    }

    if (!token) {
        container.innerHTML = `
            <p>
                Select a token to inspect its prosodic features.
            </p>
        `;

        return;
    }

    const raw =
        token.raw ?? {};

    const symbolic =
        token.symbolic ?? {};

    const linguistic =
        token.linguistic ?? {};

    container.innerHTML = `
        <section class="token-inspector">

            <header class="token-inspector-header">
                <h3>
                    ${escapeHtml(
                        token.text ?? ""
                    )}
                </h3>

                <div>
                    ${formatNumber(
                        token.start,
                        3
                    )}
                    –
                    ${formatNumber(
                        token.end,
                        3
                    )}
                    s
                </div>
            </header>

            <div class="token-details-grid">

                ${renderMetric(
                    "Duration",
                    raw.duration,
                    "s"
                )}

                ${renderMetric(
                    "Mean pitch",
                    raw.f0_mean,
                    "Hz"
                )}

                ${renderMetric(
                    "Minimum pitch",
                    raw.f0_min,
                    "Hz"
                )}

                ${renderMetric(
                    "Maximum pitch",
                    raw.f0_max,
                    "Hz"
                )}

                ${renderMetric(
                    "Pitch range",
                    raw.f0_range,
                    "Hz"
                )}

                ${renderMetric(
                    "Pitch slope",
                    raw.f0_slope
                )}

                ${renderMetric(
                    "Energy",
                    raw.energy
                )}

            </div>

            ${renderSymbolicFeatures(
                symbolic
            )}

            ${renderLinguisticFeatures(
                linguistic
            )}

            ${renderSyllables(
                raw.syllables,
                raw.prominent_syllable
            )}

        </section>
    `;
}


/**
 * Renders one numerical metric.
 */
function renderMetric(
    label,
    value,
    unit = ""
) {
    return `
        <div class="token-metric">
            <span class="token-metric-label">
                ${escapeHtml(label)}
            </span>

            <strong class="token-metric-value">
                ${
                    formatNumber(
                        value,
                        2
                    )
                }${
                    unit
                        ? ` ${escapeHtml(unit)}`
                        : ""
                }
            </strong>
        </div>
    `;
}


/**
 * Renders symbolic prosodic features.
 */
function renderSymbolicFeatures(
    symbolic
) {
    const entries =
        Object.entries(symbolic)
            .filter(
                ([, value]) =>
                    value !== null &&
                    value !== undefined &&
                    value !== ""
            );

    if (!entries.length) {
        return "";
    }

    const rows =
        entries
            .map(
                ([key, value]) => `
                    <dt>
                        ${escapeHtml(
                            humanizeKey(key)
                        )}
                    </dt>

                    <dd>
                        ${escapeHtml(
                            String(value)
                        )}
                    </dd>
                `
            )
            .join("");

    return `
        <section class="token-inspector-section">
            <h4>Symbolic</h4>

            <dl class="token-feature-list">
                ${rows}
            </dl>
        </section>
    `;
}


/**
 * Renders linguistic metadata without assuming a specific language.
 */
function renderLinguisticFeatures(
    linguistic
) {
    const entries =
        Object.entries(linguistic)
            .filter(
                ([, value]) =>
                    value !== null &&
                    value !== undefined &&
                    value !== ""
            );

    if (!entries.length) {
        return "";
    }

    const rows =
        entries
            .map(
                ([key, value]) => `
                    <dt>
                        ${escapeHtml(
                            humanizeKey(key)
                        )}
                    </dt>

                    <dd>
                        ${escapeHtml(
                            formatValue(value)
                        )}
                    </dd>
                `
            )
            .join("");

    return `
        <section class="token-inspector-section">
            <h4>Linguistic</h4>

            <dl class="token-feature-list">
                ${rows}
            </dl>
        </section>
    `;
}


/**
 * Renders syllable information and highlights the prominent syllable.
 */
function renderSyllables(
    syllables,
    prominentSyllable
) {
    if (
        !Array.isArray(syllables) ||
        !syllables.length
    ) {
        return "";
    }

    const content =
        syllables
            .map(
                (syllable, index) => {
                    const text =
                        typeof syllable === "string"
                            ? syllable
                            : syllable.text ??
                              syllable.label ??
                              "";

                    const prominent =
                        isProminentSyllable(
                            syllable,
                            index,
                            prominentSyllable
                        );

                    return `
                        <span
                            class="syllable${
                                prominent
                                    ? " prominent"
                                    : ""
                            }"
                        >
                            ${escapeHtml(text)}
                        </span>
                    `;
                }
            )
            .join("");

    return `
        <section class="token-inspector-section">
            <h4>Syllables</h4>

            <div class="syllable-list">
                ${content}
            </div>
        </section>
    `;
}


function isProminentSyllable(
    syllable,
    index,
    prominentSyllable
) {
    if (
        prominentSyllable === null ||
        prominentSyllable === undefined
    ) {
        return false;
    }

    if (
        typeof prominentSyllable ===
        "number"
    ) {
        return (
            index === prominentSyllable
        );
    }

    const text =
        typeof syllable === "string"
            ? syllable
            : syllable.text ??
              syllable.label ??
              "";

    return (
        String(text) ===
        String(prominentSyllable)
    );
}


function humanizeKey(key) {
    return key
        .replaceAll("_", " ")
        .replace(
            /\b\w/g,
            character =>
                character.toUpperCase()
        );
}


function formatValue(value) {
    if (
        typeof value === "object"
    ) {
        return JSON.stringify(value);
    }

    return String(value);
}


function formatNumber(
    value,
    decimals = 2
) {
    const number =
        Number(value);

    if (!Number.isFinite(number)) {
        return "—";
    }

    return number.toFixed(decimals);
}