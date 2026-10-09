import {
    setWaveformTime
} from "../audio/waveform.js";

import {
    getSpeakerColor
} from "../utils/speakers.js";


/**
 * Formats seconds as MM:SS.
 *
 * @param {number} seconds - Time in seconds.
 * @returns {string} Formatted time.
 */
function formatTimestamp(seconds) {
    const value = Math.max(
        0,
        Math.floor(Number(seconds) || 0)
    );

    const minutes =
        Math.floor(value / 60);

    const remaining =
        value % 60;

    return [
        String(minutes).padStart(2, "0"),
        String(remaining).padStart(2, "0"),
    ].join(":");
}


/**
 * Creates a clickable speaker intervention.
 *
 * @param {Object} group - Grouped transcription cues.
 * @returns {HTMLElement} Intervention element.
 */
function createCueElement(group) {
    const container =
        document.createElement("div");

    container.className = "transcription-cue";

    const speakerId =
        group.speaker_id || null;

    container.style.setProperty(
        "--speaker-color",
        getSpeakerColor(speakerId)
    );

    const header =
        document.createElement("div");

    header.className =
        "transcription-cue-header";

    const speaker =
        document.createElement("span");

    speaker.className =
        "transcription-cue-speaker";

    speaker.textContent =
        speakerId || "Unknown speaker";

    const timestamp =
        document.createElement("button");

    timestamp.type = "button";
    timestamp.className =
        "transcription-cue-time transcription-cue-seek";

    timestamp.textContent =
        `${formatTimestamp(group.start)} – ${formatTimestamp(group.end)}`;

    timestamp.addEventListener("click", () => {
        setWaveformTime(group.start);
    });

    header.append(
        speaker,
        timestamp
    );

    container.appendChild(header);

    for (const cue of group.cues) {
        const paragraph =
            document.createElement("button");

        paragraph.type = "button";
        paragraph.className =
            "transcription-cue-paragraph";

        paragraph.textContent =
            cue.text || "";

        paragraph.title =
            `Go to ${formatTimestamp(cue.start)}`;

        paragraph.addEventListener("click", () => {
            setWaveformTime(cue.start);
        });

        container.appendChild(paragraph);
    }

    return container;
}


/**
 * Groups consecutive transcription cues belonging
 * to the same speaker.
 *
 * @param {Array} cues - Original transcription cues.
 * @returns {Array} Grouped speaker interventions.
 */
function groupConsecutiveCues(cues) {
    const groups = [];

    for (const cue of cues) {
        const previous =
            groups[groups.length - 1];

        if (
            previous &&
            previous.speaker_id === cue.speaker_id
        ) {
            previous.end = Math.max(
                previous.end,
                cue.end
            );

            previous.cues.push(cue);
        } else {
            groups.push({
                start: cue.start,
                end: cue.end,
                speaker_id: cue.speaker_id,
                cues: [cue],
            });
        }
    }

    return groups;
}


/**
 * Renders transcription cues inside a container.
 *
 * Falls back to the complete transcription when
 * no cues are available.
 *
 * @param {HTMLElement} container - Target container.
 * @param {Object} prosodyDocument - UMUProsody document.
 */
export function renderTranscriptionCues(
    container,
    prosodyDocument
) {
    if (!container) {
        return;
    }

    container.replaceChildren();

    const cues =
        prosodyDocument.transcription_cues ?? [];

    if (!cues.length) {
        container.textContent =
            prosodyDocument.transcription || "—";

        return;
    }

    const groups =
        groupConsecutiveCues(cues);

    const fragment =
        document.createDocumentFragment();

    for (const group of groups) {
        fragment.appendChild(
            createCueElement(group)
        );
    }

    container.appendChild(fragment);
}
