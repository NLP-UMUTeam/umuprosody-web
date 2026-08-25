let wavesurfer = null;
let regionsPlugin = null;


/**
 * Creates the WaveSurfer instance if it does not already exist.
 *
 * @param {Object} options - WaveSurfer initialization options.
 * @param {string} options.container - CSS selector for the waveform container.
 * @returns {Object} WaveSurfer instance.
 */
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

    wavesurfer =
        WaveSurfer.create({
            container,
            height: 110,
            normalize: true,
            cursorWidth: 2,
            barWidth: 2,
            barGap: 1,
            barRadius: 2,

            plugins: [
                regionsPlugin,
            ],
        });

    return wavesurfer;
}


/**
 * Removes all regions from the current waveform.
 */
export function clearWaveformRegions() {
    if (!regionsPlugin) {
        return;
    }

    regionsPlugin.clearRegions();
}


/**
 * Loads an audio source into the waveform.
 *
 * @param {string|null} audioUrl - Object URL or remote audio URL.
 */
export async function loadWaveform(
    audioUrl
) {
    const instance =
        createWaveform();

    if (!audioUrl) {
        instance.empty();
        return;
    }

    await instance.load(
        audioUrl
    );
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
 * Renders word and gap regions over the waveform.
 *
 * @param {Object} prosodyDocument - ProsodyDocument returned by UMUProsody.
 * @param {Object} callbacks - Optional interaction callbacks.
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

    clearWaveformRegions();

    renderWordRegions(
        prosodyDocument.tokens ?? []
    );

    renderGapRegions(
        prosodyDocument.gaps ?? []
    );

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
                typeof onWordClick ===
                    "function"
            ) {
                onWordClick(
                    region.data.token,
                    region.data.index
                );
            }

            if (
                type === "gap" &&
                typeof onGapClick ===
                    "function"
            ) {
                onGapClick(
                    region.data.gap,
                    region.data.index
                );
            }
        }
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


function renderWordRegions(tokens) {
    tokens.forEach(
        (token, index) => {
            const start =
                Number(token.start);

            const end =
                Number(token.end);

            if (
                !Number.isFinite(start) ||
                !Number.isFinite(end) ||
                end <= start
            ) {
                return;
            }

            const region = regionsPlugin.addRegion({
                id: `word-${index}`,

                start,
                end,

                drag: false,
                resize: false,

                content: "",

                color:
                    "rgba(59, 130, 246, 0.16)",

                data: {
                    type: "word",
                    index,
                    token,
                },
            });

            region.element.style.cursor = "pointer";
        }
    );
    
}


function renderGapRegions(gaps) {
    gaps.forEach(
        (gap, index) => {
            const start =
                Number(gap.start);

            const end =
                Number(gap.end);

            if (
                !Number.isFinite(start) ||
                !Number.isFinite(end) ||
                end <= start
            ) {
                return;
            }

            const region = regionsPlugin.addRegion({
                id: `gap-${index}`,

                start,
                end,

                drag: false,
                resize: false,

                content: "",

                color:
                    getGapRegionColor(gap),

                data: {
                    type: "gap",
                    index,
                    gap,
                },
            });

            region.element.style.cursor = "pointer";
        }
    );
}


function getGapRegionColor(gap) {
    const speechRatio =
        Number(
            gap.speech_ratio
        );

    if (!Number.isFinite(speechRatio)) {
        return "rgba(245, 158, 11, 0.22)";
    }

    const alpha =
        0.18 +
        Math.min(
            1,
            Math.max(
                0,
                speechRatio
            )
        ) * 0.30;

    return `rgba(245, 158, 11, ${alpha})`;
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
 * Prefer using the audio-player controller for view-level subscriptions,
 * since it manages listener cleanup when views change.
 *
 * @param {Function} callback - Receives the current time in seconds.
 * @returns {Function|null} Unsubscribe function when supported.
 */
export function onWaveformTimeUpdate(
    callback
) {
    if (
        !wavesurfer ||
        typeof callback !== "function"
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

    wavesurfer = null;
}