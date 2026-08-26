import {
    $
} from "../utils/dom.js";


export function renderTemporalThirds(
    prosodyDocument
) {
    const pitchContainer =
        $("#pitch-thirds-chart");

    const energyContainer =
        $("#energy-thirds-chart");

    if (
        !pitchContainer ||
        !energyContainer
    ) {
        return;
    }

    if (
        typeof Plotly ===
        "undefined"
    ) {
        pitchContainer.textContent =
            "Plotly is not available.";

        energyContainer.textContent =
            "Plotly is not available.";

        return;
    }

    const dynamics =
        prosodyDocument.summary
            ?.temporal_dynamics ?? {};

    renderTemporalSummaries(
        dynamics
    );

    renderPitchThirds(
        pitchContainer,
        dynamics
    );

    renderEnergyThirds(
        energyContainer,
        dynamics
    );
}


function renderPitchThirds(
    container,
    dynamics
) {
    const values = [
        toFiniteNumber(
            dynamics.f0_mean_first_third
        ),
        toFiniteNumber(
            dynamics.f0_mean_middle_third
        ),
        toFiniteNumber(
            dynamics.f0_mean_last_third
        ),
    ];

    if (
        values.every(
            value =>
                value === null
        )
    ) {
        container.textContent =
            "No pitch thirds available.";

        return;
    }

    const trace = {
        type:
            "scatter",

        mode:
            "lines+markers",

        x: [
            "First",
            "Middle",
            "Last",
        ],

        y:
            values,

        hovertemplate:
            "%{x} third<br>" +
            "Mean F0: %{y:.2f} Hz" +
            "<extra></extra>",
    };

    const layout =
        createLayout(
            "Mean F0 (Hz)"
        );

    const range =
        getPaddedRange(
            values
        );

    if (range) {
        layout.yaxis.range =
            range;
    }

    Plotly.newPlot(
        container,
        [
            trace,
        ],
        layout,
        createConfig()
    );
}


function renderEnergyThirds(
    container,
    dynamics
) {
    const values = [
        toFiniteNumber(
            dynamics.energy_mean_first_third
        ),
        toFiniteNumber(
            dynamics.energy_mean_middle_third
        ),
        toFiniteNumber(
            dynamics.energy_mean_last_third
        ),
    ];

    if (
        values.every(
            value =>
                value === null
        )
    ) {
        container.textContent =
            "No energy thirds available.";

        return;
    }

    const trace = {
        type:
            "scatter",

        mode:
            "lines+markers",

        x: [
            "First",
            "Middle",
            "Last",
        ],

        y:
            values,

        hovertemplate:
            "%{x} third<br>" +
            "Mean energy: %{y:.4f}" +
            "<extra></extra>",
    };

    const layout =
        createLayout(
            "Energy"
        );

    const range =
        getPaddedRange(
            values
        );

    if (range) {
        layout.yaxis.range =
            range;
    }

    Plotly.newPlot(
        container,
        [
            trace,
        ],
        layout,
        createConfig()
    );
}


function createLayout(
    yAxisTitle
) {
    return {
        autosize:
            true,

        margin: {
            top: 15,
            right: 25,
            bottom: 55,
            left: 70,
        },

        xaxis: {
            title: {
                text:
                    "Utterance segment",
            },

            zeroline:
                false,
        },

        yaxis: {
            title: {
                text:
                    yAxisTitle,
            },

            zeroline:
                false,
        },

        hovermode:
            "closest",

        showlegend:
            false,
    };
}


function getPaddedRange(
    values,
    paddingRatio = 0.15
) {
    const validValues =
        values.filter(
            value =>
                value !== null &&
                Number.isFinite(value)
        );

    if (!validValues.length) {
        return undefined;
    }

    const min =
        Math.min(
            ...validValues
        );

    const max =
        Math.max(
            ...validValues
        );

    const span =
        max - min;

    const reference =
        Math.max(
            Math.abs(min),
            Math.abs(max),
            1
        );

    const padding =
        span > 0
            ? span * paddingRatio
            : reference * paddingRatio;

    return [
        min - padding,
        max + padding,
    ];
}


function createConfig() {
    return {
        responsive:
            true,

        displaylogo:
            false,

        modeBarButtonsToRemove: [
            "lasso2d",
            "select2d",
        ],
    };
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


function renderTemporalSummaries(
    dynamics
) {
    const pitchSummary =
        $("#pitch-thirds-summary");

    const energySummary =
        $("#energy-thirds-summary");

    const pitchDelta =
        getDelta(
            dynamics.f0_delta_last_first,
            dynamics.f0_mean_first_third,
            dynamics.f0_mean_last_third
        );

    const energyDelta =
        getDelta(
            dynamics.energy_delta_last_first,
            dynamics.energy_mean_first_third,
            dynamics.energy_mean_last_third
        );

    if (pitchSummary) {
        pitchSummary.textContent =
            formatDeltaSummary(
                pitchDelta,
                2,
                "Hz"
            );
    }

    if (energySummary) {
        energySummary.textContent =
            formatDeltaSummary(
                energyDelta,
                4
            );
    }
}


function getDelta(
    explicitDelta,
    first,
    last
) {
    const delta =
        toFiniteNumber(
            explicitDelta
        );

    if (delta !== null) {
        return delta;
    }

    const firstValue =
        toFiniteNumber(
            first
        );

    const lastValue =
        toFiniteNumber(
            last
        );

    if (
        firstValue === null ||
        lastValue === null
    ) {
        return null;
    }

    return (
        lastValue -
        firstValue
    );
}


function formatDeltaSummary(
    value,
    decimals,
    unit = ""
) {
    if (value === null) {
        return "";
    }

    const sign =
        value > 0
            ? "+"
            : "";

    const formatted =
        `${sign}${value.toFixed(decimals)}`;

    const suffix =
        unit
            ? ` ${unit}`
            : "";

    return (
        `${formatted}${suffix} ` +
        "from first to last third"
    );
}