import {
    $
} from "../utils/dom.js";


/**
 * Symbolic categories displayed by the prosody view.
 *
 * Order is explicit because it carries semantic meaning.
 */
const DISTRIBUTIONS = {
    Pitch: [
        "Low",
        "Mid",
        "High",
    ],

    Energy: [
        "Weak",
        "Mid",
        "Strong",
    ],

    Dur: [
        "Short",
        "Mid",
        "Long",
    ],

    Contour: [
        "Falling",
        "Flat",
        "Rising",
    ],
};


/**
 * Renders symbolic prosodic distributions.
 *
 * Values are taken directly from
 * summary.symbolic_distribution.
 *
 * @param {Object} prosodyDocument - ProsodyDocument returned by the API.
 */
export function renderSymbolicDistributions(
    prosodyDocument
) {
    const container =
        $("#symbolic-distributions");

    const distributionTemplate =
        $("#distribution-template");

    if (
        !container ||
        !distributionTemplate
    ) {
        return;
    }

    const distributions =
        prosodyDocument.summary
            ?.symbolic_distribution;

    if (
        !distributions ||
        typeof distributions !== "object"
    ) {
        renderEmptyState(
            container
        );

        return;
    }

    for (
        const [feature, categories]
        of Object.entries(
            DISTRIBUTIONS
        )
    ) {
        const distribution =
            distributions[feature];

        if (!distribution) {
            continue;
        }

        renderDistribution(
            container,
            distributionTemplate,
            feature,
            categories,
            distribution
        );
    }
}


function renderDistribution(
    container,
    template,
    feature,
    categories,
    distribution
) {
    const fragment =
        template.content.cloneNode(
            true
        );

    const title =
        $(".distribution-title", fragment);

    const entropy =
        $(".distribution-entropy", fragment);

    const bar =
        $(".distribution-bar", fragment);

    const legend =
        $(".distribution-legend", fragment);

    title.textContent =
        getFeatureLabel(feature);

    const entropyValue =
        Number(
            distribution.Entropy
        );

    entropy.textContent =
        Number.isFinite(entropyValue)
            ? `Entropy ${entropyValue.toFixed(2)}`
            : "";

    categories.forEach(
        (category, index) => {
            const value =
                Number(
                    distribution[category]
                );

            if (!Number.isFinite(value)) {
                return;
            }

            appendSegment(
                bar,
                value,
                index
            );

            appendLegendItem(
                legend,
                category,
                value,
                index
            );
        }
    );

    container.appendChild(
        fragment
    );
}


function appendSegment(
    container,
    value,
    index
) {
    const template =
        $("#distribution-segment-template");

    if (!template) {
        return;
    }

    const fragment =
        template.content.cloneNode(
            true
        );

    const segment =
        $(".distribution-segment", fragment);

    segment.style.width =
        `${value * 100}%`;

    segment.dataset.segment =
        String(index);

    container.appendChild(
        fragment
    );
}


function appendLegendItem(
    container,
    category,
    value,
    index
) {
    const template =
        $("#distribution-legend-item-template");

    if (!template) {
        return;
    }

    const fragment =
        template.content.cloneNode(
            true
        );

    const item =
        $(".distribution-legend-item", fragment);

    const marker =
        $(".distribution-marker", fragment);

    const label =
        $(".distribution-label", fragment);

    const percentage =
        $(".distribution-value", fragment);

    item.dataset.segment =
        String(index);

    marker.dataset.segment =
        String(index);

    label.textContent =
        category;

    percentage.textContent =
        `${(
            value * 100
        ).toFixed(0)}%`;

    container.appendChild(
        fragment
    );
}


function getFeatureLabel(
    feature
) {
    switch (feature) {
        case "Dur":
            return "Duration";

        default:
            return feature;
    }
}


function renderEmptyState(
    container
) {
    const message =
        document.createElement("p");

    message.className =
        "text-muted";

    message.textContent =
        "No symbolic distributions available.";

    container.appendChild(
        message
    );
}