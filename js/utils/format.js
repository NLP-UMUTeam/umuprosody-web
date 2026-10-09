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


export function formatNumber(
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


export function formatRatio(
    value,
    decimals = 1
) {
    const number =
        Number(value);

    if (!Number.isFinite(number)) {
        return "—";
    }

    return `${(
        number * 100
    ).toFixed(decimals)}%`;
}


export function formatSeconds(
    value,
    decimals = 3
) {
    const number =
        Number(value);

    if (!Number.isFinite(number)) {
        return "—";
    }

    return `${number.toFixed(
        decimals
    )} s`;
}


export function formatInterval(
    start,
    end,
    decimals = 3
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
        `${startTime.toFixed(decimals)} – ` +
        `${endTime.toFixed(decimals)} s`
    );
}