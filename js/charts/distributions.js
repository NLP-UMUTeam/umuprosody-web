import {
    $
} from "../utils/dom.js";


const DISTRIBUTIONS = [
    {
        key: "duration",
        container: "#duration-distribution-chart",
        label: "Duration",
        axisLabel: "Duration (s)",
        unit: "s",
        decimals: 3,
    },
    {
        key: "f0",
        container: "#f0-distribution-chart",
        label: "Pitch",
        axisLabel: "F0 (Hz)",
        unit: "Hz",
        decimals: 2,
    },
    {
        key: "energy",
        container: "#energy-distribution-chart",
        label: "Energy",
        axisLabel: "Energy",
        unit: "",
        decimals: 4,
    },
];

export function renderProsodicDistributions(
    prosodyDocument
) {
    const distributions =
        prosodyDocument.summary
            ?.distributions ?? {};

    for (
        const definition
        of DISTRIBUTIONS
    ) {
        renderDistribution(
            distributions[
                definition.key
            ],
            definition
        );
    }
}


function renderDistribution(
    stats,
    definition
) {
    const container =
        $(definition.container);

    if (!container) {
        return;
    }

    if (
        typeof Plotly ===
        "undefined"
    ) {
        container.textContent =
            "Plotly is not available.";

        return;
    }

    if (
        !hasDistributionData(
            stats
        )
    ) {
        container.textContent =
            "No distribution data available.";

        return;
    }

    const q1 =
        toFiniteNumber(
            stats.q25
        );

    const median =
        toFiniteNumber(
            stats.median
        );

    const q3 =
        toFiniteNumber(
            stats.q75
        );

    const min =
        toFiniteNumber(
            stats.min
        );

    const max =
        toFiniteNumber(
            stats.max
        );

    const mean =
        toFiniteNumber(
            stats.mean
        );

    const std =
        toFiniteNumber(
            stats.std
        );

    const count =
        toFiniteNumber(
            stats.count
        );

    const trace = {
        type:
            "box",

        orientation:
            "h",

        q1: [
            q1,
        ],

        median: [
            median,
        ],

        q3: [
            q3,
        ],

        lowerfence: [
            min,
        ],

        upperfence: [
            max,
        ],

        mean:
            mean !== null
                ? [
                    mean,
                ]
                : undefined,

        y: [
            0,
        ],

        width:
            0.55,

        boxmean:
            mean !== null,

        hoverinfo:
            "skip",

        name:
            definition.label,
    };

    const layout = {
        autosize:
            true,

        height:
            220,

        margin: {
            top: 35,
            right: 25,
            bottom: 55,
            left: 25,
        },

        xaxis: {
            title: {
                text:
                    definition.axisLabel,
            },

            zeroline:
                false,
        },

        yaxis: {
            visible:
                false,

            range: [
                -0.7,
                0.7,
            ],
        },

        showlegend:
            false,

        hovermode:
            false,

        annotations:
            buildAnnotations(
                {
                    min,
                    q1,
                    median,
                    q3,
                    max,
                    mean,
                    std,
                    count,
                },
                definition
            ),
    };

    const config = {
        responsive:
            true,

        displaylogo:
            false,

        modeBarButtonsToRemove: [
            "lasso2d",
            "select2d",
        ],
    };


    Plotly.newPlot(
        container,
        [
            trace,
        ],
        layout,
        config
    );
}


function buildAnnotations(
    stats,
    definition
) {
    const summary =
        buildSummaryText(
            stats,
            definition
        );

    if (!summary) {
        return [];
    }

    return [
        {
            xref:
                "paper",

            yref:
                "paper",

            x:
                0.5,

            y:
                1.05,

            text:
                summary,

            showarrow:
                false,

            xanchor:
                "center",

            yanchor:
                "bottom",
        },
    ];
}


function buildSummaryText(
    stats,
    definition
) {
    const parts = [];

    if (
        stats.mean !== null
    ) {
        parts.push(
            `Mean ${formatValue(
                stats.mean,
                definition
            )}`
        );
    }

    if (
        stats.std !== null
    ) {
        parts.push(
            `SD ${formatValue(
                stats.std,
                definition
            )}`
        );
    }

    if (
        stats.count !== null
    ) {
        parts.push(
            `n=${Math.round(
                stats.count
            )}`
        );
    }

    return parts.join(
        " · "
    );
}


function formatValue(
    value,
    definition
) {
    const formatted =
        value.toFixed(
            definition.decimals
        );

    return definition.unit
        ? `${formatted} ${definition.unit}`
        : formatted;
}


function hasDistributionData(
    stats
) {
    if (!stats) {
        return false;
    }

    return [
        stats.min,
        stats.q25,
        stats.median,
        stats.q75,
        stats.max,
    ].every(
        value =>
            toFiniteNumber(
                value
            ) !== null
    );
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