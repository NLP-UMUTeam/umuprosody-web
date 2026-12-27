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

import {
    renderGapScatter
} from "../charts/gaps.js";

const DEFAULT_PIXELS_PER_SECOND = 200;
const MIN_PIXELS_PER_SECOND = 25;
const MAX_PIXELS_PER_SECOND = 1000;
const ZOOM_FACTOR = 1.5;

let pixelsPerSecond = DEFAULT_PIXELS_PER_SECOND;


let removeTimeUpdateListener =
    null;


/**
 * Renders the temporal view for the active analysis.
 *
 * @param {Object|null} analysis - Active analysis.
 */
export async function render(analysis) {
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
            "No timeline data available.";

        return;
    }

    const template =
        await loadTemplate(
            "templates/timeline.html"
        );

    container.innerHTML =
        template;

    const prosodyDocument =
        analysis.document;

    const duration =
        getRecordingDuration(
            prosodyDocument
        );

	setupTimelineZoom(duration);
    renderAxis(duration);
    renderSpeakers(prosodyDocument, duration);
    renderWords(prosodyDocument.tokens ?? [], duration);
	setupPosVisualization(prosodyDocument.tokens ?? []);
    renderSyllables(prosodyDocument.tokens ?? [], duration);
    renderGaps(prosodyDocument.gaps ?? [], duration);

    renderGapScatter(
        prosodyDocument,
        {
            onGapSelected:
                gap => {
                    showGapSelection(
                        gap
                    );
                },
        }
    );

    bindPlaybackSync(prosodyDocument, duration);
}


function renderAxis(duration) {
    const container = $("#timeline-axis");
    const template = $("#timeline-tick-template");

    if (!container || !template || duration <= 0) {
        return;
    }

    container.replaceChildren();

    const width = container.clientWidth;
    const pxPerSecond = width / duration;

    // Aim for approximately 120 px between ticks.
    const desiredInterval = 120 / pxPerSecond;

    const intervals = [
        0.1, 0.2, 0.5,
        1, 2, 5, 10, 15, 30,
        60, 120, 300, 600
    ];

    const interval =
        intervals.find(value => value >= desiredInterval)
        ?? intervals[intervals.length - 1];

    for (let time = 0; time <= duration; time += interval) {
        const ratio = time / duration;

        const fragment =
            template.content.cloneNode(true);

        const tick = $(".timeline-tick", fragment);
        const label = $(".timeline-tick-label", fragment);

        tick.style.left = `${ratio * 100}%`;
        label.textContent = `${time.toFixed(1)} s`;

        container.appendChild(fragment);
    }
}


/**
 * Renders speaker turns on the common timeline.
 *
 * The track is hidden when diarization is unavailable.
 *
 * @param {Object} prosodyDocument - UMUProsody document.
 * @param {number} duration - Recording duration.
 */
function renderSpeakers(
    prosodyDocument,
    duration
) {
    const track =
        $("#timeline-speakers-track");

    const container =
        $("#timeline-speakers");

    const template =
        $("#timeline-speaker-template");

    const count =
        $("#timeline-speaker-count");

    const diarization =
        prosodyDocument.diarization;

    const turns =
        prosodyDocument.speaker_turns ?? [];

    if (
        !track ||
        !container ||
        !template
    ) {
        return;
    }

    const enabled =
        diarization != null;

    track.hidden =
        !enabled;

    if (!enabled) {
        return;
    }

    if (count) {
        const speakerCount =
            diarization.speaker_count ?? 0;

        count.textContent =
            `${speakerCount} speakers · ${turns.length} turns`;
    }

    for (const turn of turns) {
        const fragment =
            template.content.cloneNode(true);

        const item =
            $(".timeline-speaker", fragment);

        const label =
            $(".timeline-item-label", fragment);

        positionTimelineItem(
            item,
            turn.start,
            turn.end,
            duration
        );

        item.style.setProperty(
            "--speaker-color",
            getSpeakerColor(
                turn.speaker_id
            )
        );

        label.textContent =
            turn.speaker_id ?? "Unknown";

        item.title =
            `${turn.speaker_id ?? "Unknown speaker"}\n` +
            buildTimeTitle(
                turn.start,
                turn.end
            );

        item.addEventListener(
            "click",
            () => {
                setWaveformTime(
                    turn.start
                );

                showSpeakerSelection(
                    turn
                );
            }
        );

        container.appendChild(
            fragment
        );
    }
}


/**
 * Displays information about a selected speaker turn.
 *
 * @param {Object} turn - Speaker turn.
 */
function showSpeakerSelection(turn) {
    showSelection(
        `Speaker: ${turn.speaker_id ?? "Unknown"}`,
        [
            {
                label: "Start",
                value: formatSeconds(
                    turn.start
                ),
            },
            {
                label: "End",
                value: formatSeconds(
                    turn.end
                ),
            },
            {
                label: "Duration",
                value: formatSeconds(
                    Number(turn.end) -
                    Number(turn.start)
                ),
            },
        ]
    );
}


/**
 * Renders word-level alignment regions.
 */
function renderWords(
    tokens,
    duration
) {
    const container =
        $("#timeline-words");

    const template =
        $("#timeline-word-template");

    const count =
        $("#timeline-word-count");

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

    for (
        let index = 0;
        index < tokens.length;
        index += 1
    ) {
        const token =
            tokens[index];

        const fragment =
            template.content.cloneNode(
                true
            );

        const item =
            $(".timeline-word", fragment);

        const label =
            $(".timeline-item-label", fragment);

        positionTimelineItem(
            item,
            token.start,
            token.end,
            duration
        );

        item.dataset.tokenIndex =
            String(index);

        label.textContent =
            token.text ?? "";

        item.title =
            buildTimeTitle(
                token.start,
                token.end
            );

        item.addEventListener(
            "click",
            () => {
                setWaveformTime(
                    token.start
                );

                showWordSelection(
                    token
                );
            }
        );

        container.appendChild(
            fragment
        );
    }
}


/**
 * Renders syllables from every aligned token.
 */
function renderSyllables(
    tokens,
    duration
) {
    const container =
        $("#timeline-syllables");

    const template =
        $("#timeline-syllable-template");

    const count =
        $("#timeline-syllable-count");

    if (
        !container ||
        !template
    ) {
        return;
    }

    let syllableCount = 0;

    for (
        let tokenIndex = 0;
        tokenIndex < tokens.length;
        tokenIndex += 1
    ) {
        const token =
            tokens[tokenIndex];

        const syllables =
            token.raw?.syllables ?? [];

        for (
            let syllableIndex = 0;
            syllableIndex < syllables.length;
            syllableIndex += 1
        ) {
            const syllable =
                syllables[
                    syllableIndex
                ];

            const fragment =
                template.content.cloneNode(
                    true
                );

            const item =
                $(".timeline-syllable", fragment);

            const label =
                $(".timeline-item-label", fragment);

            positionTimelineItem(
                item,
                syllable.start,
                syllable.end,
                duration
            );

            item.dataset.tokenIndex =
                String(tokenIndex);

            item.dataset.syllableIndex =
                String(syllableIndex);

            label.textContent =
                syllable.text ?? "";

            if (
                token.raw
                    ?.prominent_syllable ===
                syllableIndex
            ) {
                item.classList.add(
                    "prominent"
                );
            }

            item.title =
                buildTimeTitle(
                    syllable.start,
                    syllable.end
                );

            item.addEventListener(
                "click",
                () => {
                    setWaveformTime(
                        syllable.start
                    );

                    showSyllableSelection(
                        token,
                        syllable,
                        syllableIndex
                    );
                }
            );

            container.appendChild(
                fragment
            );

            syllableCount += 1;
        }
    }

    if (count) {
        count.textContent =
            `${syllableCount} syllables`;
    }
}


/**
 * Renders alignment gaps.
 */
function renderGaps(
    gaps,
    duration
) {
    const container =
        $("#timeline-gaps");

    const template =
        $("#timeline-gap-template");

    const count =
        $("#timeline-gap-count");

    if (
        !container ||
        !template
    ) {
        return;
    }

    if (count) {
        count.textContent =
            `${gaps.length} gaps`;
    }

    for (
        let index = 0;
        index < gaps.length;
        index += 1
    ) {
        const gap =
            gaps[index];

        const fragment =
            template.content.cloneNode(
                true
            );

        const item =
            $(".timeline-gap", fragment);

        const label =
            $(".timeline-item-label", fragment);

        positionTimelineItem(
            item,
            gap.start,
            gap.end,
            duration
        );

        item.dataset.gapIndex =
            String(index);

        item.dataset.gapKind =
            gap.kind ?? "";

        label.textContent =
            getGapLabel(gap);

        item.title =
            buildGapTitle(
                gap
            );

        item.addEventListener(
            "click",
            () => {
                setWaveformTime(
                    gap.start
                );

                showGapSelection(
                    gap
                );
            }
        );

        container.appendChild(
            fragment
        );
    }
}


/**
 * Places an element proportionally on the common timeline.
 */
function positionTimelineItem(
    element,
    start,
    end,
    duration
) {
    const startTime =
        Number(start);

    const endTime =
        Number(end);

    if (
        !Number.isFinite(startTime) ||
        !Number.isFinite(endTime) ||
        !Number.isFinite(duration) ||
        duration <= 0
    ) {
        return;
    }

    const left =
        Math.max(
            0,
            startTime / duration
        ) * 100;

    const width =
        Math.max(
            0,
            (
                endTime -
                startTime
            ) / duration
        ) * 100;

    element.style.left =
        `${left}%`;

    element.style.width =
        `${width}%`;
}


/**
 * Displays information about a selected word.
 */
function showWordSelection(
    token
) {
    showSelection(
        `Word: ${token.text ?? ""}`,
        [
            {
                label: "Start",
                value:
                    formatSeconds(
                        token.start
                    ),
            },
            {
                label: "End",
                value:
                    formatSeconds(
                        token.end
                    ),
            },
            {
                label: "Duration",
                value:
                    formatSeconds(
                        token.raw?.duration
                    ),
            },
            {
                label: "Pitch",
                value:
                    formatValue(
                        token.raw?.f0_mean,
                        "Hz"
                    ),
            },
            {
                label: "Energy",
                value:
                    formatValue(
                        token.raw?.energy
                    ),
            },
            {
                label: "Contour",
                value:
                    token.symbolic
                        ?.Contour ??
                    "—",
            },
        ]
    );
}


/**
 * Displays information about a selected syllable.
 */
function showSyllableSelection(
    token,
    syllable,
    syllableIndex
) {
    const prominent =
        token.raw
            ?.prominent_syllable ===
        syllableIndex;

    showSelection(
        `Syllable: ${syllable.text ?? ""}`,
        [
            {
                label: "Word",
                value:
                    token.text ?? "—",
            },
            {
                label: "Start",
                value:
                    formatSeconds(
                        syllable.start
                    ),
            },
            {
                label: "End",
                value:
                    formatSeconds(
                        syllable.end
                    ),
            },
            {
                label: "Duration",
                value:
                    formatSeconds(
                        syllable.duration
                    ),
            },
            {
                label: "Pitch",
                value:
                    formatValue(
                        syllable.f0_mean,
                        "Hz"
                    ),
            },
            {
                label: "Energy",
                value:
                    formatValue(
                        syllable.energy
                    ),
            },
            {
                label: "Prominent",
                value:
                    prominent
                        ? "Yes"
                        : "No",
            },
        ]
    );
}


/**
 * Displays information about a selected alignment gap.
 */
function showGapSelection(
    gap
) {
    showSelection(
        `Gap: ${humanizeGapKind(
            gap.kind
        )}`,
        [
            {
                label: "Start",
                value:
                    formatSeconds(
                        gap.start
                    ),
            },
            {
                label: "End",
                value:
                    formatSeconds(
                        gap.end
                    ),
            },
            {
                label: "Duration",
                value:
                    formatSeconds(
                        Number(gap.end) -
                        Number(gap.start)
                    ),
            },
            {
                label: "Left word",
                value:
                    gap.left_word ??
                    "—",
            },
            {
                label: "Right word",
                value:
                    gap.right_word ??
                    "—",
            },
            {
                label: "Speech ratio",
                value:
                    formatRatio(
                        gap.speech_ratio
                    ),
            },
            {
                label: "Voiced ratio",
                value:
                    formatRatio(
                        gap.raw
                            ?.voiced_ratio
                    ),
            },
            {
                label: "Energy",
                value:
                    formatValue(
                        gap.raw?.energy
                    ),
            },
        ]
    );
}


/**
 * Populates the generic selection panel.
 */
function showSelection(
    title,
    properties
) {
    const panel =
        $("#timeline-selection-panel");

    const titleElement =
        $("#timeline-selection-title");

    const details =
        $("#timeline-selection-details");

    const template =
        $("#timeline-property-template");

    if (
        !panel ||
        !titleElement ||
        !details ||
        !template
    ) {
        return;
    }

    details.innerHTML = "";

    titleElement.textContent =
        title;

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
            String(
                property.value ??
                "—"
            );

        details.appendChild(
            fragment
        );
    }

    panel.classList.remove(
        "hidden"
    );
}


/**
 * Returns the full recording duration.
 */
function getRecordingDuration(
    prosodyDocument
) {
    const duration =
        Number(
            prosodyDocument.summary
                ?.recording
                ?.duration
        );

    if (
        Number.isFinite(duration) &&
        duration > 0
    ) {
        return duration;
    }

    return getFallbackDuration(
        prosodyDocument
    );
}


/**
 * Falls back to the latest known timestamp.
 */
function getFallbackDuration(
    prosodyDocument
) {
    const times = [
        ...(prosodyDocument.tokens ?? [])
            .flatMap(
                token => [
                    Number(token.start),
                    Number(token.end),
                ]
            ),

        ...(prosodyDocument.gaps ?? [])
            .flatMap(
                gap => [
                    Number(gap.start),
                    Number(gap.end),
                ]
            ),
    ].filter(
        Number.isFinite
    );

    return times.length
        ? Math.max(...times)
        : 0;
}


function getGapLabel(gap) {
    switch (gap.kind) {
        case "leading":
            return "Leading";

        case "trailing":
            return "Trailing";

        case "inter_word":
            return "Gap";

        default:
            return "Gap";
    }
}


function humanizeGapKind(kind) {
    if (!kind) {
        return "Unknown";
    }

    return kind
        .replaceAll("_", " ")
        .replace(
            /\b\w/g,
            character =>
                character.toUpperCase()
        );
}


function buildTimeTitle(
    start,
    end
) {
    return (
        `${formatSeconds(start)} – ` +
        `${formatSeconds(end)}`
    );
}


function buildGapTitle(gap) {
    return [
        humanizeGapKind(
            gap.kind
        ),
        buildTimeTitle(
            gap.start,
            gap.end
        ),
        `Speech ratio: ${
            formatRatio(
                gap.speech_ratio
            )
        }`,
    ].join("\n");
}


function formatSeconds(value) {
    const number =
        Number(value);

    if (!Number.isFinite(number)) {
        return "—";
    }

    return `${number.toFixed(3)} s`;
}


function formatRatio(value) {
    const number =
        Number(value);

    if (!Number.isFinite(number)) {
        return "—";
    }

    return `${(
        number * 100
    ).toFixed(1)}%`;
}


function formatValue(
    value,
    unit = ""
) {
    const number =
        Number(value);

    if (!Number.isFinite(number)) {
        return "—";
    }

    const formatted =
        number.toFixed(2);

    return unit
        ? `${formatted} ${unit}`
        : formatted;
}


/**
 * Synchronizes timeline items with audio playback.
 *
 * @param {Object} prosodyDocument - Current ProsodyDocument.
 */
function bindPlaybackSync(prosodyDocument, duration) {
    removeTimeUpdateListener =
        addTimeUpdateListener(time => {
            updateActiveTimelineItem(
                time,
                prosodyDocument
            );

            followTimelinePlayback(time, duration);
        });
}


function updateActiveTimelineItem(
    time,
    prosodyDocument
) {
    clearTimelinePlaybackState();

    const tokens =
        prosodyDocument.tokens ?? [];

    const gaps =
        prosodyDocument.gaps ?? [];

    const tokenIndex =
        findTimedItemIndex(
            tokens,
            time
        );

    if (tokenIndex !== -1) {
        const word =
            document.querySelector(
                `.timeline-word[data-token-index="${tokenIndex}"]`
            );

        word?.classList.add(
            "playing"
        );

        highlightActiveSyllable(
            tokens[tokenIndex],
            tokenIndex,
            time
        );

        return;
    }

    const gapIndex =
        findTimedItemIndex(
            gaps,
            time
        );

    if (gapIndex !== -1) {
        const gap =
            document.querySelector(
                `.timeline-gap[data-gap-index="${gapIndex}"]`
            );

        gap?.classList.add(
            "playing"
        );
    }
}


function findTimedItemIndex(
    items,
    time
) {
    return items.findIndex(
        item =>
            time >=
                Number(item.start) &&
            time <
                Number(item.end)
    );
}


function highlightActiveSyllable(
    token,
    tokenIndex,
    time
) {
    const syllables =
        token.raw?.syllables ?? [];

    const syllableIndex =
        findTimedItemIndex(
            syllables,
            time
        );

    if (syllableIndex === -1) {
        return;
    }

    const syllable =
        document.querySelector(
            `.timeline-syllable[data-token-index="${tokenIndex}"][data-syllable-index="${syllableIndex}"]`
        );

    syllable?.classList.add(
        "playing"
    );
}


export function cleanup() {
    if (
        removeTimeUpdateListener
    ) {
        removeTimeUpdateListener();

        removeTimeUpdateListener =
            null;
    }
}


/**
 * Removes the playback highlight from all timeline items.
 */
function clearTimelinePlaybackState() {
    document
        .querySelectorAll(
            ".timeline-item.playing"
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
 * Applies PoS colors automatically when available.
 */
function setupPosVisualization(tokens) {
    const words =
        $("#timeline-words");

    const legend =
        $("#timeline-pos-legend");

    if (!words || !legend) {
        return;
    }

    const availablePos =
        new Set();

    tokens.forEach((token, index) => {
        const annotations =
            token.linguistic?.words ?? [];

        const pos =
            annotations.find(word => word.pos)?.pos;

        const item =
            words.querySelector(
                `.timeline-word[data-token-index="${index}"]`
            );

        if (!item || !pos) {
            return;
        }

        item.dataset.pos = pos;

        annotations.forEach(word => {
            if (word.pos) {
                availablePos.add(word.pos);
            }
        });

        item.title +=
            "\nPoS: " +
            annotations
                .filter(word => word.pos)
                .map(word => `${word.text}: ${word.pos}`)
                .join(", ");
    });

    const hasPos =
        availablePos.size > 0;

    words.classList.toggle(
        "show-pos",
        hasPos
    );

    legend.hidden =
        !hasPos;

    if (hasPos) {
        renderPosLegend(
            legend,
            availablePos
        );
    }
}


/**
 * Creates the PoS legend using categories present
 * in the current analysis.
 */
function renderPosLegend(container, categories) {
    container.replaceChildren();

    for (const pos of [...categories].sort()) {
        const item =
            document.createElement("span");

        item.className =
            "timeline-pos-legend-item";

        const marker =
            document.createElement("span");

        marker.className =
            "timeline-pos-marker";

        marker.dataset.pos = pos;

        const label =
            document.createElement("span");

        label.textContent = pos;

        item.append(marker, label);

        container.appendChild(item);
    }
}


function setupTimelineZoom(duration) {
    const scroll = $("#timeline");

    const zoomIn = $("#timeline-zoom-in");
    const zoomOut = $("#timeline-zoom-out");
    const zoomFit = $("#timeline-zoom-fit");

    if (!scroll || duration <= 0) {
        return;
    }

    pixelsPerSecond = DEFAULT_PIXELS_PER_SECOND;

    zoomIn?.addEventListener("click", () => {
        setTimelineZoom(
            pixelsPerSecond * ZOOM_FACTOR,
            duration
        );
    });

    zoomOut?.addEventListener("click", () => {
        setTimelineZoom(
            pixelsPerSecond / ZOOM_FACTOR,
            duration
        );
    });

    zoomFit?.addEventListener("click", () => {
        const fitZoom = scroll.clientWidth / duration;

        setTimelineZoom(fitZoom, duration);
    });

    setTimelineZoom(pixelsPerSecond, duration);
}


function setTimelineZoom(zoom, duration) {
    const scroll = $("#timeline");
    const content = $(".timeline-content", scroll);
    const label = $("#timeline-zoom-label");

    if (!scroll || !content || duration <= 0) {
        return;
    }

    const oldWidth = content.getBoundingClientRect().width;

    // Preserve the time at the center of the viewport.
    const centerTime = oldWidth > 0
        ? (
            scroll.scrollLeft +
            scroll.clientWidth / 2
          ) / oldWidth * duration
        : 0;

    pixelsPerSecond = Math.max(
        MIN_PIXELS_PER_SECOND,
        Math.min(MAX_PIXELS_PER_SECOND, zoom)
    );

    const newWidth = Math.max(
        scroll.clientWidth,
        duration * pixelsPerSecond
    );

    content.style.width = `${newWidth}px`;

    if (label) {
        label.textContent =
            `${Math.round(newWidth / duration)} px/s`;
    }

    const newScrollLeft =
        centerTime / duration * newWidth -
        scroll.clientWidth / 2;

    scroll.scrollLeft = Math.max(
        0,
        newScrollLeft
    );

    renderAxis(duration);
}


function followTimelinePlayback(time, duration) {
    const scroll = $("#timeline");
    const content = $(".timeline-content", scroll);

    if (!scroll || !content || duration <= 0) {
        return;
    }

    const width = content.offsetWidth;
    const viewportWidth = scroll.clientWidth;

    if (width <= viewportWidth) {
        return;
    }

    const position = (time / duration) * width;

    const visibleStart = scroll.scrollLeft;
    const visibleEnd = visibleStart + viewportWidth;

    // Keep playback within the central 60% of the viewport.
    const leftThreshold = visibleStart + viewportWidth * 0.2;
    const rightThreshold = visibleEnd - viewportWidth * 0.2;

    if (position > rightThreshold) {
        scroll.scrollLeft =
            position - viewportWidth * 0.2;
    } else if (position < leftThreshold) {
        scroll.scrollLeft =
            position - viewportWidth * 0.8;
    }
}