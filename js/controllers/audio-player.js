import {
    $
} from "../utils/dom.js";

import {
    formatTime
} from "../utils/format.js";

import {
    createWaveform,
    loadWaveform,
    playPauseWaveform,
    renderWaveformRegions,
    setWaveformTime,
    highlightWaveformAtTime,
    setWaveformZoom,
    changeWaveformZoom,
    resetWaveformZoom,
    getWaveformZoom,
    getWaveformZoomLimits
} from "../audio/waveform.js";

let wavesurfer = null;

const timeUpdateListeners =
    new Set();

/**
 * Initializes the WaveSurfer instance and binds player controls.
 */
export function initializeAudioPlayer() {
    wavesurfer =
        createWaveform();

    const playButton =
        $("#play-button");

    const currentTime =
        $("#audio-current-time");

    const duration =
        $("#audio-duration");

    playButton?.addEventListener(
        "click",
        () => {
            playPauseWaveform();
        }
    );

    bindKeyboardShortcuts();
    bindZoomControls();

    wavesurfer.on(
        "ready",
        () => {
            if (playButton) {
                playButton.disabled =
                    false;
            }

            if (duration) {
                duration.textContent =
                    formatTime(
                        wavesurfer.getDuration()
                    );
            }
        }
    );

    wavesurfer.on(
        "timeupdate",
        time => {
            if (currentTime) {
                currentTime.textContent =
                    formatTime(time);
            }

            highlightWaveformAtTime(
                time
            );

            for (
                const listener
                of timeUpdateListeners
            ) {
                listener(time);
            }
        }
    );

    wavesurfer.on(
        "play",
        () => {
            if (playButton) {
                playButton.textContent =
                    "Pause";
            }
        }
    );

    wavesurfer.on(
        "pause",
        () => {
            if (playButton) {
                playButton.textContent =
                    "Play";
            }
        }
    );

    wavesurfer.on(
        "finish",
        () => {
            if (playButton) {
                playButton.textContent =
                    "Play";
            }
        }
    );
}


/**
 * Renders the active audio in the player.
 *
 * @param {Object|null} analysis - Active analysis.
 */
export async function renderActiveAudio(
    analysis
) {
    const transcription =
        $("#current-transcription");

    const playButton =
        $("#play-button");

    const currentTime =
        $("#audio-current-time");

    const duration =
        $("#audio-duration");

    if (!analysis) {
        resetPlayer();

        if (transcription) {
            transcription.textContent = "";
        }

        return;
    }

    if (transcription) {
        transcription.textContent =
            analysis.name;
    }

    if (playButton) {
        playButton.disabled = true;
        playButton.textContent = "Play";
    }

    if (currentTime) {
        currentTime.textContent = "00:00";
    }

    if (duration) {
        duration.textContent = "00:00";
    }

    await loadWaveform(
        analysis.audioUrl
    );

    if (analysis.document) {
        renderWaveformRegions(
            analysis.document
        );
    }
}


/**
 * Refreshes waveform annotations for an analyzed audio.
 *
 * @param {Object|null} analysis - Active analysis.
 */
export function refreshAudioAnnotations(
    analysis
) {
    if (
        !analysis?.document
    ) {
        return;
    }

    renderWaveformRegions(
        analysis.document
    );
}


/**
 * Binds global keyboard shortcuts for the audio player.
 */
function bindKeyboardShortcuts() {
    document.addEventListener(
        "keydown",
        handleKeyboardShortcut
    );
}


/**
 * Handles keyboard shortcuts for audio playback.
 *
 * Space:
 *     Play / pause
 *
 * ArrowLeft / ArrowRight:
 *     Seek 2 seconds
 *
 * Shift + ArrowLeft / ArrowRight:
 *     Seek 5 seconds
 *
 * @param {KeyboardEvent} event - Keyboard event.
 */
function handleKeyboardShortcut(
    event
) {
    if (
        shouldIgnoreKeyboardShortcut(
            event
        )
    ) {
        return;
    }

    if (!wavesurfer) {
        return;
    }

    switch (event.code) {
        case "Space":
            event.preventDefault();

            playPauseWaveform();

            break;

        case "ArrowLeft":
            event.preventDefault();

            seekRelative(
                event.shiftKey
                    ? -5
                    : -2
            );

            break;

        case "ArrowRight":
            event.preventDefault();

            seekRelative(
                event.shiftKey
                    ? 5
                    : 2
            );

            break;
    }
}


/**
 * Moves playback relative to the current position.
 *
 * @param {number} seconds - Signed number of seconds.
 */
function seekRelative(
    seconds
) {
    if (!wavesurfer) {
        return;
    }

    const currentTime =
        wavesurfer.getCurrentTime();

    const duration =
        wavesurfer.getDuration();

    if (
        !Number.isFinite(currentTime) ||
        !Number.isFinite(duration) ||
        duration <= 0
    ) {
        return;
    }

    const targetTime =
        Math.min(
            duration,
            Math.max(
                0,
                currentTime + seconds
            )
        );

    setWaveformTime(
        targetTime
    );
}


/**
 * Returns true when global audio shortcuts should not run.
 *
 * This prevents shortcuts from interfering with forms,
 * editable text and buttons.
 *
 * @param {KeyboardEvent} event - Keyboard event.
 * @returns {boolean}
 */
function shouldIgnoreKeyboardShortcut(
    event
) {
    const target =
        event.target;

    if (!(target instanceof HTMLElement)) {
        return false;
    }

    if (
        target.matches(
            "input, textarea, select"
        )
    ) {
        return true;
    }

    if (
        target.isContentEditable
    ) {
        return true;
    }

    return false;
}


/**
 * Resets the player controls when no analysis is active.
 */
function resetPlayer() {
    const playButton =
        $("#play-button");

    const currentTime =
        $("#audio-current-time");

    const duration =
        $("#audio-duration");

    if (playButton) {
        playButton.disabled = true;
        playButton.textContent = "Play";
    }

    if (currentTime) {
        currentTime.textContent =
            "00:00";
    }

    if (duration) {
        duration.textContent =
            "00:00";
    }
}


/**
 * Registers a listener for playback time updates.
 *
 * @param {Function} listener - Callback receiving the current time.
 * @returns {Function} Function that removes the listener.
 */
export function addTimeUpdateListener(
    listener
) {
    if (
        typeof listener !==
        "function"
    ) {
        return () => {};
    }

    timeUpdateListeners.add(
        listener
    );

    return () => {
        timeUpdateListeners.delete(
            listener
        );
    };
}


/**
 * Removes all view-level playback listeners.
 */
export function clearTimeUpdateListeners() {
    timeUpdateListeners.clear();
}


/**
 * Binds waveform zoom controls.
 */
function bindZoomControls() {
    const zoomOutButton =
        $("#waveform-zoom-out");

    const zoomInButton =
        $("#waveform-zoom-in");

    const zoomResetButton =
        $("#waveform-zoom-reset");

    const zoomSlider =
        $("#waveform-zoom");

    const zoomValue =
        $("#waveform-zoom-value");

    const limits =
        getWaveformZoomLimits();

    if (zoomSlider) {
        zoomSlider.min =
            limits.min;

        zoomSlider.max =
            limits.max;

        zoomSlider.value =
            getWaveformZoom();

        zoomSlider.addEventListener(
            "input",
            () => {
                const value =
                    setWaveformZoom(
                        zoomSlider.value
                    );

                updateZoomControls(
                    value
                );
            }
        );
    }

    zoomOutButton?.addEventListener(
        "click",
        () => {
            const value =
                changeWaveformZoom(
                    -25
                );

            updateZoomControls(
                value
            );
        }
    );

    zoomInButton?.addEventListener(
        "click",
        () => {
            const value =
                changeWaveformZoom(
                    25
                );

            updateZoomControls(
                value
            );
        }
    );

    zoomResetButton?.addEventListener(
        "click",
        () => {
            const value =
                resetWaveformZoom();

            updateZoomControls(
                value
            );
        }
    );

    updateZoomControls(
        getWaveformZoom()
    );
}


/**
 * Synchronizes zoom UI controls.
 *
 * @param {number} value - Current zoom level.
 */
function updateZoomControls(
    value
) {
    const zoomSlider =
        $("#waveform-zoom");

    const zoomValue =
        $("#waveform-zoom-value");

    if (zoomSlider) {
        zoomSlider.value =
            value;
    }

    if (zoomValue) {
        zoomValue.textContent =
            `${Math.round(value)} px/s`;
    }
}