let wavesurfer = null;
let regionsPlugin = null;

const waveformRegions =
    new Map();

let activeRegionId = null;

let wordClickCallback =
    null;

let gapClickCallback =
    null;

const MIN_ZOOM =
    20;

const MAX_ZOOM =
    500;

const DEFAULT_ZOOM =
    50;

let waveformZoom =
    DEFAULT_ZOOM;

const SPEAKER_COLORS = [
    [59, 130, 246],
    [16, 185, 129],
    [168, 85, 247],
    [249, 115, 22],
    [236, 72, 153],
];

function getSpeakerRegionColor(
    speakerId,
    alpha = 0.18
) {
    if (!speakerId) {
        return `rgba(148, 163, 184, ${alpha})`;
    }

    const match =
        String(speakerId).match(/(\d+)$/);

    const index = match
        ? Number(match[1]) % SPEAKER_COLORS.length
        : 0;

    const [r, g, b] =
        SPEAKER_COLORS[index];

    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}


/**
 * Creates the WaveSurfer instance and its Regions plugin.
 *
 * @param {Object} options - WaveSurfer initialization options.
 * @param {string} options.container - CSS selector for the waveform container.
 * @returns {Object} WaveSurfer instance.
 */
export function createWaveform({
    container = "#waveform",
} = {}) {
    if (wavesurfer) {
        return wavesurfer;
    }

    regionsPlugin =
        WaveSurfer.Regions.create();

    bindRegionEvents();

    wavesurfer =
        WaveSurfer.create({
            container,
            height: 110,
            normalize: true,
            cursorWidth: 2,
            barWidth: 2,
            barGap: 1,
            barRadius: 2,

            minPxPerSec:
                waveformZoom,

            plugins: [
                regionsPlugin,
            ],
        });

    return wavesurfer;
}


/**
 * Binds region interaction events once.
 */
function bindRegionEvents() {
    if (!regionsPlugin) {
        return;
    }

    regionsPlugin.on(
        "region-clicked",
        (
            region,
            event
        ) => {
            event.stopPropagation();

            seekToRegionClick(
                region,
                event
            );

            const type =
                region.data?.type;

            if (
                type === "word" &&
                typeof wordClickCallback ===
                    "function"
            ) {
                wordClickCallback(
                    region.data.token,
                    region.data.index
                );
            }

            if (
                type === "gap" &&
                typeof gapClickCallback ===
                    "function"
            ) {
                gapClickCallback(
                    region.data.gap,
                    region.data.index
                );
            }
        }
    );
}


/**
 * Removes all regions from the current waveform.
 */
export function clearWaveformRegions() {
    if (!regionsPlugin) {
        return;
    }

    regionsPlugin.clearRegions();

    waveformRegions.clear();

    activeRegionId = null;
}


/**
 * Loads an audio source into the waveform.
 *
 * @param {string|null} audioUrl - Object URL or remote audio URL.
 */
export async function loadWaveform(audioUrl) {
    const instance = createWaveform();

    // Remove annotations belonging to the previous audio.
    clearWaveformRegions();

    // Reset callbacks associated with previous annotations.
    wordClickCallback = null;
    gapClickCallback = null;

    if (!audioUrl) {
        instance.empty();
        return;
    }

    await instance.load(audioUrl);
}


/**
 * Toggles waveform playback.
 */
export function playPauseWaveform() {
    if (!wavesurfer) {
        return;
    }

    wavesurfer.playPause();
}


/**
 * Pauses waveform playback.
 */
export function pauseWaveform() {
    if (!wavesurfer) {
        return;
    }

    wavesurfer.pause();
}


/**
 * Moves playback to a specific position.
 *
 * @param {number} seconds - Target position in seconds.
 */
export function setWaveformTime(
    seconds
) {
    if (!wavesurfer) {
        return;
    }

    const time =
        Number(seconds);

    if (!Number.isFinite(time)) {
        return;
    }

    wavesurfer.setTime(
        time
    );
}


/**
 * Sets the waveform zoom level.
 *
 * The value represents the number of pixels used
 * to render one second of audio.
 *
 * @param {number} value - Pixels per second.
 * @returns {number} Applied zoom level.
 */
export function setWaveformZoom(
    value
) {
    const zoom =
        Number(value);

    if (!Number.isFinite(zoom)) {
        return waveformZoom;
    }

    waveformZoom =
        Math.min(
            MAX_ZOOM,
            Math.max(
                MIN_ZOOM,
                zoom
            )
        );

    if (wavesurfer) {
        wavesurfer.zoom(
            waveformZoom
        );
    }

    return waveformZoom;
}


/**
 * Changes the waveform zoom relative
 * to its current value.
 *
 * @param {number} delta - Zoom increment.
 * @returns {number} Applied zoom level.
 */
export function changeWaveformZoom(
    delta
) {
    const amount =
        Number(delta);

    if (!Number.isFinite(amount)) {
        return waveformZoom;
    }

    return setWaveformZoom(
        waveformZoom + amount
    );
}


/**
 * Restores the default waveform zoom.
 *
 * @returns {number} Applied zoom level.
 */
export function resetWaveformZoom() {
    return setWaveformZoom(
        DEFAULT_ZOOM
    );
}


/**
 * Returns the current waveform zoom.
 *
 * @returns {number}
 */
export function getWaveformZoom() {
    return waveformZoom;
}


/**
 * Returns waveform zoom limits.
 *
 * @returns {{min: number, max: number, defaultValue: number}}
 */
export function getWaveformZoomLimits() {
    return {
        min:
            MIN_ZOOM,

        max:
            MAX_ZOOM,

        defaultValue:
            DEFAULT_ZOOM,
    };
}


/**
 * Renders word and gap regions over the waveform.
 *
 * @param {Object} prosodyDocument - ProsodyDocument returned by UMUProsody.
 * @param {Object} callbacks - Optional interaction callbacks.
 * @param {Function|null} callbacks.onWordClick - Word click callback.
 * @param {Function|null} callbacks.onGapClick - Gap click callback.
 */
export function renderWaveformRegions(
    prosodyDocument,
    {
        onWordClick = null,
        onGapClick = null,
    } = {}
) {
    if (!regionsPlugin) {
        return;
    }

    wordClickCallback =
        onWordClick;

    gapClickCallback =
        onGapClick;

    clearWaveformRegions();

    const hasDiarization =
        Boolean(prosodyDocument.diarization);

    renderWordRegions(
        prosodyDocument.tokens ?? [],
        hasDiarization
    );

    renderGapRegions(
        prosodyDocument.gaps ?? []
    );
}


/**
 * Seeks to the exact position clicked inside a region.
 *
 * @param {Object} region - WaveSurfer region.
 * @param {MouseEvent} event - Click event.
 */
function seekToRegionClick(
    region,
    event
) {
    if (!wavesurfer) {
        return;
    }

    const element =
        region.element;

    if (!element) {
        setWaveformTime(
            region.start
        );

        return;
    }

    const rect =
        element.getBoundingClientRect();

    if (rect.width <= 0) {
        setWaveformTime(
            region.start
        );

        return;
    }

    const ratio =
        Math.min(
            1,
            Math.max(
                0,
                (
                    event.clientX -
                    rect.left
                ) /
                rect.width
            )
        );

    const time =
        region.start +
        (
            region.end -
            region.start
        ) *
        ratio;

    setWaveformTime(
        time
    );
}


/**
 * Renders word regions.
 *
 * @param {Array} tokens - Prosody tokens.
 */
function renderWordRegions(
    tokens,
    hasDiarization = false
) {
    tokens.forEach(
        (
            token,
            index
        ) => {
            const start =
                Number(
                    token.start
                );

            const end =
                Number(
                    token.end
                );

            if (
                !Number.isFinite(start) ||
                !Number.isFinite(end) ||
                end <= start
            ) {
                return;
            }

            const speakerId =
                typeof token.speaker === "string"
                    ? token.speaker
                    : token.speaker?.id ??
                      token.speaker?.speaker_id ??
                      null;

            const baseColor = hasDiarization
                ? getSpeakerRegionColor(speakerId, 0.18)
                : "rgba(59, 130, 246, 0.16)";

            const activeColor = hasDiarization
                ? getSpeakerRegionColor(speakerId, 0.48)
                : "rgba(59, 130, 246, 0.48)";

            const region =
                regionsPlugin.addRegion({
                    id:
                        `word-${index}`,

                    start,
                    end,

                    drag:
                        false,

                    resize:
                        false,

                    content:
                        "",

                    color:
                        baseColor,

                    data: {
                        type: "word",
                        index,
                        token,
                        speakerId,
                        baseColor,
                        activeColor,
                    },
                });

            waveformRegions.set(
                region.id,
                {
                    region,
                    start,
                    end,

                    type:
                        "word",
                }
            );
        }
    );
}


/**
 * Renders gap regions.
 *
 * @param {Array} gaps - Prosody gaps.
 */
function renderGapRegions(
    gaps
) {
    gaps.forEach(
        (
            gap,
            index
        ) => {
            const start =
                Number(
                    gap.start
                );

            const end =
                Number(
                    gap.end
                );

            if (
                !Number.isFinite(start) ||
                !Number.isFinite(end) ||
                end <= start
            ) {
                return;
            }

            const baseColor =
                getGapRegionColor(
                    gap
                );

            const region =
                regionsPlugin.addRegion({
                    id:
                        `gap-${index}`,

                    start,
                    end,

                    drag:
                        false,

                    resize:
                        false,

                    content:
                        "",

                    color:
                        baseColor,

                    data: {
                        type:
                            "gap",

                        index,
                        gap,
                        baseColor,

                        activeColor:
                            "rgba(107, 114, 128, 0.65)",
                    },
                });

            waveformRegions.set(
                region.id,
                {
                    region,
                    start,
                    end,

                    type:
                        "gap",
                }
            );
        }
    );
}


/**
 * Returns the display color for a gap region.
 *
 * Gap opacity is influenced by the proportion
 * of speech detected inside the gap.
 *
 * @param {Object} gap - Prosody gap.
 * @returns {string}
 */
function getGapRegionColor(gap) {
    const speechRatio =
        Number(gap.speech_ratio);

    if (!Number.isFinite(speechRatio)) {
        return "rgba(107, 114, 128, 0.22)";
    }

    const alpha =
        0.18 +
        Math.min(
            1,
            Math.max(0, speechRatio)
        ) * 0.30;

    return `rgba(107, 114, 128, ${alpha})`;
}


/**
 * Returns the current WaveSurfer instance.
 *
 * @returns {Object|null}
 */
export function getWaveform() {
    return wavesurfer;
}


/**
 * Returns the current playback position.
 *
 * @returns {number}
 */
export function getWaveformTime() {
    if (!wavesurfer) {
        return 0;
    }

    return wavesurfer.getCurrentTime();
}


/**
 * Returns the loaded audio duration.
 *
 * @returns {number}
 */
export function getWaveformDuration() {
    if (!wavesurfer) {
        return 0;
    }

    return wavesurfer.getDuration();
}


/**
 * Registers a callback for waveform time updates.
 *
 * Prefer using the audio-player controller for
 * view-level subscriptions, since it manages
 * listener cleanup when views change.
 *
 * @param {Function} callback - Receives the current time in seconds.
 * @returns {Function|null} Unsubscribe function when supported.
 */
export function onWaveformTimeUpdate(
    callback
) {
    if (
        !wavesurfer ||
        typeof callback !==
            "function"
    ) {
        return null;
    }

    return wavesurfer.on(
        "timeupdate",
        callback
    );
}


/**
 * Destroys the current WaveSurfer instance.
 */
export function destroyWaveform() {
    if (!wavesurfer) {
        return;
    }

    wavesurfer.destroy();

    wavesurfer =
        null;

    regionsPlugin =
        null;

    waveformRegions.clear();

    activeRegionId =
        null;

    wordClickCallback =
        null;

    gapClickCallback =
        null;

    waveformZoom =
        DEFAULT_ZOOM;
}


/**
 * Highlights the word or gap containing
 * the current playback time.
 *
 * @param {number} time - Current playback time in seconds.
 */
export function highlightWaveformAtTime(
    time
) {
    const currentTime =
        Number(time);

    if (
        !Number.isFinite(
            currentTime
        )
    ) {
        clearActiveWaveformRegion();

        return;
    }

    const activeRegion =
        findRegionAtTime(
            currentTime
        );

    if (!activeRegion) {
        clearActiveWaveformRegion();

        return;
    }

    setActiveWaveformRegion(
        activeRegion
    );
}


/**
 * Finds the waveform region containing
 * the given time.
 *
 * Words take precedence over gaps if
 * regions overlap.
 *
 * @param {number} time - Playback time in seconds.
 * @returns {Object|null}
 */
function findRegionAtTime(
    time
) {
    let activeGap =
        null;

    for (
        const entry
        of waveformRegions.values()
    ) {
        if (
            time < entry.start ||
            time >= entry.end
        ) {
            continue;
        }

        if (
            entry.type ===
            "word"
        ) {
            return entry.region;
        }

        if (
            entry.type ===
            "gap"
        ) {
            activeGap =
                entry.region;
        }
    }

    return activeGap;
}


/**
 * Activates one waveform region.
 *
 * @param {Object} region - WaveSurfer region.
 */
function setActiveWaveformRegion(
    region
) {
    if (
        activeRegionId ===
        region.id
    ) {
        return;
    }

    clearActiveWaveformRegion();

    activeRegionId =
        region.id;

    region.element
        ?.part
        .add(
            "active"
        );
}


/**
 * Restores the previously active region.
 */
function clearActiveWaveformRegion() {
    if (!activeRegionId) {
        return;
    }

    const entry =
        waveformRegions.get(
            activeRegionId
        );

    const region =
        entry?.region;

    region?.element
        ?.part
        .remove(
            "active"
        );

    activeRegionId =
        null;
}