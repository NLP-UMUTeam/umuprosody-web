import {
    $
} from "../utils/dom.js";


/**
 * Renders the compact prosodic profile provided by UMUProsody.
 *
 * Values are obtained directly from summary.ascii.bars.
 * No additional scores are derived in the frontend.
 *
 * @param {Object} prosodyDocument - ProsodyDocument returned by the API.
 */
export function renderProsodicProfile(
    prosodyDocument
) {
    const container =
        $("#prosody-profile");

    const template =
        $("#profile-item-template");

    if (
        !container ||
        !template
    ) {
        return;
    }

    const bars =
        prosodyDocument.summary
            ?.ascii
            ?.bars;

    if (
        !bars ||
        typeof bars !== "object"
    ) {
        renderEmptyProfile(
            container
        );

        return;
    }

    const entries =
        Object.entries(bars);

    if (!entries.length) {
        renderEmptyProfile(
            container
        );

        return;
    }

    for (
        const [key, rawValue]
        of entries
    ) {
        const percentage =
            extractPercentage(
                rawValue
            );

        if (percentage === null) {
            continue;
        }

        const fragment =
            template.content.cloneNode(
                true
            );

        const label =
            $(".profile-item-label", fragment);

        const value =
            $(".profile-item-value", fragment);

        const bar =
            $(".profile-bar", fragment);

        const barValue =
            $(".profile-bar-value", fragment);

        label.textContent =
            humanizeKey(key);

        value.textContent =
            `${percentage}%`;

        bar.setAttribute(
            "aria-valuenow",
            String(percentage)
        );

        /*
         * Width is data-driven and therefore intentionally set inline.
         */
        barValue.style.width =
            `${percentage}%`;

        container.appendChild(
            fragment
        );
    }
}


/**
 * Extracts a percentage from UMUProsody's ASCII bar representation.
 *
 * Example:
 * "█████████░ 94%" -> 94
 *
 * @param {*} value - ASCII bar value.
 * @returns {number|null}
 */
function extractPercentage(value) {
    if (
        typeof value === "number"
    ) {
        return clampPercentage(
            value
        );
    }

    if (
        typeof value !== "string"
    ) {
        return null;
    }

    const match =
        value.match(
            /(-?\d+(?:\.\d+)?)\s*%/
        );

    if (!match) {
        return null;
    }

    return clampPercentage(
        Number(match[1])
    );
}


function clampPercentage(value) {
    if (!Number.isFinite(value)) {
        return null;
    }

    return Math.min(
        100,
        Math.max(
            0,
            value
        )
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


function renderEmptyProfile(
    container
) {
    const message =
        document.createElement("p");

    message.className =
        "text-muted";

    message.textContent =
        "No prosodic profile available.";

    container.appendChild(
        message
    );
}