/**
 * Formats a time value in seconds as MM:SS.
 *
 * @param {number} seconds - Time in seconds.
 * @returns {string}
 */
export function formatTime(seconds) {
    if (
        seconds === null ||
        seconds === undefined ||
        Number.isNaN(seconds)
    ) {
        return "00:00";
    }

    const minutes =
        Math.floor(seconds / 60);

    const remainingSeconds =
        Math.floor(seconds % 60);

    return (
        String(minutes).padStart(2, "0") +
        ":" +
        String(remainingSeconds).padStart(2, "0")
    );
} 