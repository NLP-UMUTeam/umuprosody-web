import {
    $
} from "../utils/dom.js";

import {
    formatNumber,
    formatRatio
} from "../utils/format.js";


export function renderContourShape(
    prosodyDocument
) {
    const contourShape =
        prosodyDocument.summary
            ?.contour_shape ?? {};

    renderContourChannel({
        containerPrefix:
            "pitch",

        peakCount:
            contourShape.pitch_peak_count,

        peakDensity:
            contourShape.pitch_peak_density,

        peakPosition:
            contourShape.pitch_peak_position_mean,

        peakPositionStd:
            contourShape.pitch_peak_position_std,

        prominenceMean:
            contourShape.pitch_peak_prominence_mean,

        prominenceMax:
            contourShape.pitch_peak_prominence_max,

        roughness:
            contourShape.pitch_curve_roughness,

        prominenceUnit:
            "Hz",

        roughnessUnit:
            "Hz",
    });

    renderContourChannel({
        containerPrefix:
            "energy",

        peakCount:
            contourShape.energy_peak_count,

        peakDensity:
            contourShape.energy_peak_density,

        peakPosition:
            contourShape.energy_peak_position_mean,

        peakPositionStd:
            contourShape.energy_peak_position_std,

        prominenceMean:
            contourShape.energy_peak_prominence_mean,

        prominenceMax:
            contourShape.energy_peak_prominence_max,

        roughness:
            contourShape.energy_curve_roughness,

        prominenceUnit:
            "",

        roughnessUnit:
            "",
    });
}


function renderContourChannel({
    containerPrefix,
    peakCount,
    peakDensity,
    peakPosition,
    peakPositionStd,
    prominenceMean,
    prominenceMax,
    roughness,
    prominenceUnit,
    roughnessUnit,
}) {
    renderSummary(
        containerPrefix,
        peakCount,
        peakDensity
    );

    renderPeakPosition(
        containerPrefix,
        peakPosition,
        peakPositionStd
    );

    renderMetrics(
        containerPrefix,
        {
            prominenceMean,
            prominenceMax,
            roughness,
            prominenceUnit,
            roughnessUnit,
        }
    );
}


function renderSummary(
    prefix,
    peakCount,
    peakDensity
) {
    const container =
        $(`#${prefix}-contour-summary`);

    if (!container) {
        return;
    }

    const count =
        Number.isFinite(
            Number(peakCount)
        )
            ? Number(peakCount)
            : null;

    const density =
        Number.isFinite(
            Number(peakDensity)
        )
            ? Number(peakDensity)
            : null;

    if (
        count === null &&
        density === null
    ) {
        container.textContent =
            "No peak data available.";

        return;
    }

    const parts = [];

    if (count !== null) {
        parts.push(
            `${count} ${
                count === 1
                    ? "peak"
                    : "peaks"
            }`
        );
    }

    if (density !== null) {
        parts.push(
            `density ${formatNumber(
                density,
                3
            )}`
        );
    }

    container.textContent =
        parts.join(" · ");
}


function renderPeakPosition(
    prefix,
    mean,
    std
) {
    const container =
        $(`#${prefix}-peak-position`);

    if (!container) {
        return;
    }

    const position =
        toFiniteNumber(mean);

    const positionStd =
        toFiniteNumber(std);

    container.innerHTML =
        "";

    if (position === null) {
        container.textContent =
            "No peak position data available.";

        return;
    }

    const clampedPosition =
        Math.min(
            1,
            Math.max(
                0,
                position
            )
        );

    const wrapper =
        document.createElement(
            "div"
        );

    wrapper.className =
        "peak-position-content";

    const label =
        document.createElement(
            "div"
        );

    label.className =
        "peak-position-label";

    label.textContent =
        "Mean peak position";

    const scale =
        document.createElement(
            "div"
        );

    scale.className =
        "peak-position-scale";

    const track =
        document.createElement(
            "div"
        );

    track.className =
        "peak-position-track";

    const marker =
        document.createElement(
            "span"
        );

    marker.className =
        "peak-position-marker";

    marker.style.left =
        `${clampedPosition * 100}%`;

    track.appendChild(
        marker
    );

    const axis =
        document.createElement(
            "div"
        );

    axis.className =
        "peak-position-axis";

    axis.innerHTML = `
        <span>0%</span>
        <strong>
            ${formatRatio(
                clampedPosition
            )}
        </strong>
        <span>100%</span>
    `;

    scale.appendChild(
        track
    );

    scale.appendChild(
        axis
    );

    wrapper.appendChild(
        label
    );

    wrapper.appendChild(
        scale
    );

    if (positionStd !== null) {
        const spread =
            document.createElement(
                "div"
            );

        spread.className =
            "text-muted";

        spread.textContent =
            `Position SD: ${formatNumber(
                positionStd,
                3
            )}`;

        wrapper.appendChild(
            spread
        );
    }

    container.appendChild(
        wrapper
    );
}


function renderMetrics(
    prefix,
    {
        prominenceMean,
        prominenceMax,
        roughness,
        prominenceUnit,
        roughnessUnit,
    }
) {
    const container =
        $(`#${prefix}-contour-metrics`);

    const template =
        $("#metric-template");

    if (
        !container ||
        !template
    ) {
        return;
    }

    const metrics = [
        {
            label:
                "Mean prominence",

            value:
                formatNumber(
                    prominenceMean,
                    prominenceUnit
                        ? 2
                        : 4,
                    prominenceUnit
                ),
        },

        {
            label:
                "Max prominence",

            value:
                formatNumber(
                    prominenceMax,
                    prominenceUnit
                        ? 2
                        : 4,
                    prominenceUnit
                ),
        },

        {
            label:
                "Roughness",

            value:
                formatNumber(
                    roughness,
                    roughnessUnit
                        ? 2
                        : 4,
                    roughnessUnit
                ),
        },
    ];

    container.innerHTML =
        "";

    for (
        const metric
        of metrics
    ) {
        const fragment =
            template.content.cloneNode(
                true
            );

        const label =
            $(".metric-label", fragment);

        const value =
            $(".metric-value", fragment);

        label.textContent =
            metric.label;

        value.textContent =
            metric.value;

        container.appendChild(
            fragment
        );
    }
}


function toFiniteNumber(
    value
) {
    if (
        value === null ||
        value === undefined
    ) {
        return null;
    }

    const number =
        Number(value);

    return Number.isFinite(
        number
    )
        ? number
        : null;
}