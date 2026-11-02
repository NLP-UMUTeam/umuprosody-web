import {
    $
} from "../utils/dom.js";

import {
    loadTemplate
} from "../utils/template.js";

import {
    setWaveformTime
} from "../audio/waveform.js";

import {
    addTimeUpdateListener
} from "../controllers/audio-player.js";

import {
    getSpeakerColor
} from "../utils/speakers.js";

let currentAnalysis =
    null;

let removeTimeUpdateListener =
    null;

let selectedTokenIndex =
    null;

let playingTokenIndex =
    null;


/**
 * Renders the token inspection view.
 *
 * @param {Object|null} analysis - Active analysis.
 */
export async function render(
    analysis
) {
    cleanup();

    const container =
        $("#analysis-view");

    if (!container) {
        return;
    }

    if (
        !analysis ||
        !analysis.document
    ) {
        container.textContent =
            "No token data available.";

        return;
    }

    const template =
        await loadTemplate(
            "templates/tokens.html"
        );

    container.innerHTML =
        template;

    currentAnalysis =
        analysis;

    const tokens =
        analysis.document.tokens ?? [];

    renderTokenList(
        tokens
    );

    bindPlaybackSync(
        tokens
    );

    if (
        Number.isInteger(
            analysis.selectedToken
        )
    ) {
        selectToken(
            analysis.selectedToken,
            {
                seek: false,
            }
        );
    }
}


/**
 * Renders the token list.
 *
 * @param {Object[]} tokens - Token list.
 */
function renderTokenList(
    tokens
) {
    const container =
        $("#tokens-list");

    const template =
        $("#token-item-template");

    const count =
        $("#tokens-count");

    if (
        !container ||
        !template
    ) {
        return;
    }

    if (count) {
        count.textContent =
            `${tokens.length} tokens`;
    }

    tokens.forEach(
        (token, index) => {
            const fragment =
                template.content.cloneNode(
                    true
                );

            const item =
                $(".token-item", fragment);

            const text =
                $(".token-item-text", fragment);

            const time =
                $(".token-item-time", fragment);

            item.dataset.tokenIndex =
                String(index);

            const speakerId =
                token.speaker?.id ?? null;

            if (
                currentAnalysis
                    ?.document
                    ?.diarization != null &&
                speakerId
            ) {
                item.style.setProperty(
                    "--speaker-color",
                    getSpeakerColor(speakerId)
                );

                item.classList.add(
                    "has-speaker"
                );

                item.title =
                    speakerId;
            }

            text.textContent =
                token.text ?? "";

            time.textContent =
                formatInterval(
                    token.start,
                    token.end
                );

            item.addEventListener(
                "click",
                () => {
                    selectToken(
                        index,
                        {
                            seek: true,
                        }
                    );
                }
            );

            container.appendChild(
                fragment
            );
        }
    );
}


/**
 * Selects a token and renders its inspector.
 *
 * @param {number} index - Token index.
 * @param {Object} options - Selection options.
 * @param {boolean} options.seek - Whether playback should seek to token start.
 */
function selectToken(
    index,
    {
        seek = true,
    } = {}
) {
    const tokens =
        currentAnalysis
            ?.document
            ?.tokens ?? [];

    const token =
        tokens[index];

    if (!token) {
        return;
    }

    selectedTokenIndex =
        index;

    currentAnalysis.selectedToken =
        index;

    updateSelectedTokenStyle();

    renderTokenInspector(
        token,
        index
    );
    
    renderTokenSpeaker(
        token
    );

    if (seek) {
        setWaveformTime(
            token.start
        );
    }
}


/**
 * Renders token details.
 */
function renderTokenInspector(
    token,
    tokenIndex
) {
    const empty =
        $("#token-inspector-empty");

    const content =
        $("#token-inspector-content");

    const title =
        $("#token-inspector-title");

    const time =
        $("#token-inspector-time");

    if (empty) {
        empty.classList.add(
            "hidden"
        );
    }

    if (content) {
        content.classList.remove(
            "hidden"
        );
    }

    if (title) {
        title.textContent =
            token.text ?? "Token";
    }

    if (time) {
        time.textContent =
            formatInterval(
                token.start,
                token.end
            );
    }

	renderTokenPos(token);
    renderRawFeatures(token);
    renderNormalizedFeatures(token);
    renderSymbolicFeatures(token);

    renderSyllables(
        token,
        tokenIndex
    );
}


/**
 * Renders raw token features.
 */
function renderRawFeatures(
    token
) {
    const metrics = [
        {
            label: "Duration",
            value:
                formatNumber(
                    token.raw?.duration,
                    3,
                    "s"
                ),
        },
        {
            label: "Energy",
            value:
                formatNumber(
                    token.raw?.energy,
                    3
                ),
        },
        {
            label: "Mean F0",
            value:
                formatNumber(
                    token.raw?.f0_mean,
                    2,
                    "Hz"
                ),
        },
        {
            label: "Minimum F0",
            value:
                formatNumber(
                    token.raw?.f0_min,
                    2,
                    "Hz"
                ),
        },
        {
            label: "Maximum F0",
            value:
                formatNumber(
                    token.raw?.f0_max,
                    2,
                    "Hz"
                ),
        },
        {
            label: "F0 range",
            value:
                formatNumber(
                    token.raw?.f0_range,
                    2,
                    "Hz"
                ),
        },
        {
            label: "F0 slope",
            value:
                formatNumber(
                    token.raw?.f0_slope,
                    2
                ),
        },
    ];

    renderPropertyList(
        "#token-raw-features",
        metrics
    );
}



/**
 * Renders global and optional speaker-normalized features.
 */
function renderNormalizedFeatures(token) {
    const list =
        $("#token-normalized-features");

    const table =
        $("#token-normalized-table");

    if (!list || !table) {
        return;
    }

    const global =
        token.normalized ?? {};

    const speaker =
        token.feats?.speaker_normalized;

    list.hidden = true;
    table.hidden = !false;

    const features = [
        {
            label: "F0",
            key: "f0_z",
        },
        {
            label: "Energy",
            key: "energy_z",
        },
        {
            label: "Duration",
            key: "duration_z",
        },
    ];


    const tbody =
        table.querySelector("tbody");

    tbody.replaceChildren();

    for (const feature of features) {
        const row =
            document.createElement("tr");

        const name =
            document.createElement("td");

        name.textContent =
            feature.label;

        const globalCell =
            document.createElement("td");

        globalCell.textContent =
            formatOptionalNumber(
                global[feature.key]
            );

        const speakerCell =
            document.createElement("td");

        speakerCell.textContent =
            formatOptionalNumber(
                speaker?.[feature.key]
            );

        row.append(
            name,
            globalCell,
            speakerCell
        );

        tbody.appendChild(row);
    }
}


/**
 * Formats nullable numeric values without treating null as zero.
 */
function formatOptionalNumber(value) {
    if (value == null || value === "") {
        return "—";
    }

    const number = Number(value);

    return Number.isFinite(number)
        ? number.toFixed(2)
        : "—";
}



/**
 * Renders symbolic token features.
 */
function renderSymbolicFeatures(
    token
) {
    const container =
        $("#token-symbolic-features");

    const template =
        $("#token-badge-template");

    if (
        !container ||
        !template
    ) {
        return;
    }

    container.innerHTML = "";

    const labels = {
        Pitch: "Pitch",
        Energy: "Energy",
        Dur: "Duration",
        Contour: "Contour",
        Rate: "Rate",
        Prom: "Prominence",
    };

    for (
        const [key, label]
        of Object.entries(
            labels
        )
    ) {
        const value =
            token.symbolic?.[key];

        if (
            value === null ||
            value === undefined ||
            value === "_"
        ) {
            continue;
        }

        const fragment =
            template.content.cloneNode(
                true
            );

        const labelElement =
            $(".badge-label", fragment);

        const valueElement =
            $(".badge-value", fragment);

        labelElement.textContent =
            label;

        valueElement.textContent =
            value;

        container.appendChild(
            fragment
        );
    }
}


/**
 * Renders syllables belonging to the selected token.
 */
function renderSyllables(
    token,
    tokenIndex
) {
    const container =
        $("#token-syllables");

    const template =
        $("#token-syllable-template");

    if (
        !container ||
        !template
    ) {
        return;
    }

    container.innerHTML = "";

    const syllables =
        token.raw?.syllables ?? [];

    if (!syllables.length) {
        const message =
            document.createElement(
                "p"
            );

        message.className =
            "text-muted";

        message.textContent =
            "No syllable information available.";

        container.appendChild(
            message
        );

        return;
    }

    syllables.forEach(
        (
            syllable,
            syllableIndex
        ) => {
            const fragment =
                template.content.cloneNode(
                    true
                );

            const item =
                $(".syllable", fragment);

            const text =
                $(".syllable-text", fragment);

            const time =
                $(".syllable-time", fragment);

            text.textContent =
                syllable.text ?? "";

            time.textContent =
                formatInterval(
                    syllable.start,
                    syllable.end
                );

            if (
                token.raw
                    ?.prominent_syllable ===
                syllableIndex
            ) {
                item.classList.add(
                    "prominent"
                );

                text.textContent =
                    `${syllable.text ?? ""} ★`;

                item.title =
                    "Prominent syllable";
            }

            item.dataset.tokenIndex =
                String(tokenIndex);

            item.dataset.syllableIndex =
                String(
                    syllableIndex
                );

            item.addEventListener(
                "click",
                () => {
                    setWaveformTime(
                        syllable.start
                    );
                }
            );

            container.appendChild(
                fragment
            );
        }
    );
}


/**
 * Renders a generic property list.
 */
function renderPropertyList(
    selector,
    properties
) {
    const container =
        $(selector);

    const template =
        $("#token-property-template");

    if (
        !container ||
        !template
    ) {
        return;
    }

    container.innerHTML = "";

    for (
        const property of properties
    ) {
        const fragment =
            template.content.cloneNode(
                true
            );

        const label =
            $("dt", fragment);

        const value =
            $("dd", fragment);

        label.textContent =
            property.label;

        value.textContent =
            property.value;

        container.appendChild(
            fragment
        );
    }
}


/**
 * Synchronizes the token list with audio playback.
 */
function bindPlaybackSync(
    tokens
) {
    removeTimeUpdateListener =
        addTimeUpdateListener(
            time => {
                updatePlayingToken(
                    tokens,
                    time
                );
            }
        );
}


/**
 * Updates the currently playing token.
 */
function updatePlayingToken(
    tokens,
    time
) {
    const index =
        findTokenAtTime(
            tokens,
            time
        );

    if (
        index ===
        playingTokenIndex
    ) {
        updatePlayingSyllable(
            tokens[index],
            index,
            time
        );

        return;
    }

    playingTokenIndex =
        index;

    updatePlayingTokenStyle();

    if (index !== -1) {
        updatePlayingSyllable(
            tokens[index],
            index,
            time
        );
    } else {
        clearPlayingSyllables();
    }
}


/**
 * Finds the token containing the current playback time.
 */
function findTokenAtTime(
    tokens,
    time
) {
    return tokens.findIndex(
        token =>
            time >=
                Number(token.start) &&
            time <
                Number(token.end)
    );
}


/**
 * Highlights the current token in the list.
 */
function updatePlayingTokenStyle() {
    document
        .querySelectorAll(
            ".token-item.playing"
        )
        .forEach(
            item => {
                item.classList.remove(
                    "playing"
                );
            }
        );

    if (playingTokenIndex === -1) {
        return;
    }

    const item =
        document.querySelector(
            `.token-item[data-token-index="${playingTokenIndex}"]`
        );

    item?.classList.add(
        "playing"
    );
}


/**
 * Highlights the selected token.
 */
function updateSelectedTokenStyle() {
    document
        .querySelectorAll(
            ".token-item.selected"
        )
        .forEach(
            item => {
                item.classList.remove(
                    "selected"
                );
            }
        );

    if (
        !Number.isInteger(
            selectedTokenIndex
        )
    ) {
        return;
    }

    const item =
        document.querySelector(
            `.token-item[data-token-index="${selectedTokenIndex}"]`
        );

    item?.classList.add(
        "selected"
    );
}


/**
 * Highlights the syllable currently being played when the
 * inspector belongs to the active token.
 */
function updatePlayingSyllable(
    token,
    tokenIndex,
    time
) {
    clearPlayingSyllables();

    if (
        !token ||
        selectedTokenIndex !==
            tokenIndex
    ) {
        return;
    }

    const syllables =
        token.raw?.syllables ?? [];

    const syllableIndex =
        syllables.findIndex(
            syllable =>
                time >=
                    Number(
                        syllable.start
                    ) &&
                time <
                    Number(
                        syllable.end
                    )
        );

    if (
        syllableIndex === -1
    ) {
        return;
    }

    const item =
        document.querySelector(
            `.syllable[data-token-index="${tokenIndex}"][data-syllable-index="${syllableIndex}"]`
        );

    item?.classList.add(
        "playing"
    );
}


function clearPlayingSyllables() {
    document
        .querySelectorAll(
            ".syllable.playing"
        )
        .forEach(
            element => {
                element.classList.remove(
                    "playing"
                );
            }
        );
}


/**
 * Releases view-level playback subscriptions.
 */
export function cleanup() {
    if (
        removeTimeUpdateListener
    ) {
        removeTimeUpdateListener();

        removeTimeUpdateListener =
            null;
    }

    currentAnalysis =
        null;

    selectedTokenIndex =
        null;

    playingTokenIndex =
        null;
}


function formatInterval(
    start,
    end
) {
    const startTime =
        Number(start);

    const endTime =
        Number(end);

    if (
        !Number.isFinite(startTime) ||
        !Number.isFinite(endTime)
    ) {
        return "—";
    }

    return (
        `${startTime.toFixed(3)} – ` +
        `${endTime.toFixed(3)} s`
    );
}


function formatNumber(
    value,
    decimals = 2,
    unit = ""
) {
    const number =
        Number(value);

    if (!Number.isFinite(number)) {
        return "—";
    }

    const formatted =
        number.toFixed(
            decimals
        );

    return unit
        ? `${formatted} ${unit}`
        : formatted;
}


/**
 * Renders optional speaker information for a token.
 *
 * @param {Object} token - Selected token.
 */
function renderTokenSpeaker(token) {
    const container =
        $("#token-speaker-info");

    if (!container) {
        return;
    }

    const speaker =
        token.speaker;

    const speakerId =
        speaker?.id ?? null;

    const hasDiarization =
        currentAnalysis
            ?.document
            ?.diarization != null;

    if (!hasDiarization) {
        container.classList.add(
            "hidden"
        );

        return;
    }

    container.classList.remove(
        "hidden"
    );

    const color =
        $("#token-speaker-color");

    const id =
        $("#token-speaker-id");

    const ratio =
        $("#token-speaker-ratio");

    if (color) {
        color.style.backgroundColor =
            getSpeakerColor(speakerId);
    }

    if (id) {
        id.textContent =
            speakerId ?? "Unknown speaker";
    }

    if (ratio) {
        const value =
            Number(speaker?.ratio);

        ratio.textContent =
            Number.isFinite(value)
                ? `· Temporal overlap: ${(value * 100).toFixed(1)}%`
                : "";
    }
}

/**
 * Renders linguistic PoS annotations for the selected token.
 */
function renderTokenPos(token) {
    const container =
        $("#token-pos-badges");

    if (!container) {
        return;
    }

    container.replaceChildren();

    const annotations =
        token.linguistic?.words ?? [];

    const validAnnotations =
        annotations.filter(word => word.pos);

    container.hidden =
        validAnnotations.length === 0;

    for (const word of validAnnotations) {
        const badge =
            document.createElement("span");

        badge.className =
            "token-pos-badge";

        badge.textContent =
            word.pos;

        badge.title =
            `${word.text}: ${word.pos}`;

        container.appendChild(badge);
    }
}