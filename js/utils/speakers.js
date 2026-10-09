const SPEAKER_COLORS = [
    "#3B82F6",
    "#10B981",
    "#A855F7",
    "#F97316",
    "#EC4899",
    "#06B6D4",
];

const DEFAULT_COLOR = "#9CA3AF";


/**
 * Returns the display color associated with a speaker.
 *
 * @param {string|null} speakerId - Speaker identifier.
 * @returns {string} CSS color.
 */
export function getSpeakerColor(speakerId) {
    if (!speakerId) {
        return DEFAULT_COLOR;
    }

    const match = String(speakerId).match(/(\d+)$/);

    if (!match) {
        return DEFAULT_COLOR;
    }

    const index =
        Number(match[1]) % SPEAKER_COLORS.length;

    return SPEAKER_COLORS[index];
}