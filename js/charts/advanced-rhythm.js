import {
    $
} from "../utils/dom.js";


export function renderAdvancedRhythmChart(
    prosodyDocument
) {
    const container =
        $("#advanced-rhythm-gaps-chart");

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

    const rhythm =
        prosodyDocument.summary
            ?.advanced_rhythm ?? {};

    const values = [
        toFiniteNumber(
            rhythm.inter_word_gap_count_short
        ),
        toFiniteNumber(
            rhythm.inter_word_gap_count_mid
        ),
        toFiniteNumber(
            rhythm.inter_word_gap_count_long
        ),
    ];

    if (
        values.every(
            value =>
                value === null
        )
    ) {
        container.textContent =
            "No gap class data available.";

        return;
    }

    const trace = {
        type:
            "bar",

        x: [
            "Short",
            "Mid",
            "Long",
        ],

        y:
            values.map(
                value =>
                    value ?? 0
            ),

        text:
            values.map(
                value =>
                    value ?? 0
            ),

        textposition:
            "auto",

        hovertemplate:
            "%{x} gaps: %{y}" +
            "<extra></extra>",
    };

    const layout = {
        autosize:
            true,

        height:
            260,

        margin: {
            top: 20,
            right: 20,
            bottom: 55,
            left: 55,
        },

        xaxis: {
            title: {
                text:
                    "Gap class",
            },

            zeroline:
                false,
        },

        yaxis: {
            title: {
                text:
                    "Count",
            },

            rangemode:
                "tozero",

            dtick:
                1,

            zeroline:
                false,
        },

        showlegend:
            false,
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