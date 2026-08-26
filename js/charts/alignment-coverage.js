import {
    $
} from "../utils/dom.js";


export function renderAlignmentCoverage(
    prosodyDocument
) {
    const container =
        $("#alignment-coverage-chart");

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

    const recording =
        prosodyDocument.summary
            ?.recording ?? {};

    const alignedRatio =
        toFiniteNumber(
            recording.aligned_ratio
        );

    const unalignedRatio =
        toFiniteNumber(
            recording.unaligned_ratio
        );

    if (
        alignedRatio === null &&
        unalignedRatio === null
    ) {
        container.textContent =
            "No alignment coverage data available.";

        return;
    }

    const aligned =
        alignedRatio !== null
            ? alignedRatio * 100
            : Math.max(
                0,
                100 -
                (
                    unalignedRatio *
                    100
                )
            );

    const unaligned =
        unalignedRatio !== null
            ? unalignedRatio * 100
            : Math.max(
                0,
                100 - aligned
            );

    const traces = [
        {
            type:
                "bar",

            orientation:
                "h",

            x: [
                aligned,
            ],

            y: [
                "Coverage",
            ],

            width:
                0.5,

            name:
                "Aligned",

            text: [
                `Aligned ${aligned.toFixed(1)}%`,
            ],

            textposition:
                "inside",

            hovertemplate:
                "Aligned: %{x:.1f}%" +
                "<extra></extra>",
        },

        {
            type:
                "bar",

            orientation:
                "h",

            x: [
                unaligned,
            ],

            y: [
                "Coverage",
            ],

            width:
                0.5,

            name:
                "Unaligned",

            text: [
                `Unaligned ${unaligned.toFixed(1)}%`,
            ],

            textposition:
                "inside",

            hovertemplate:
                "Unaligned: %{x:.1f}%" +
                "<extra></extra>",
        },
    ];

    const layout = {
        autosize:
            true,

        height:
            95,

        barmode:
            "stack",

        margin: {
            top: 5,
            right: 15,
            bottom: 30,
            left: 15,
        },

        xaxis: {
            range: [
                0,
                100,
            ],

            ticksuffix:
                "%",

            dtick:
                20,

            showgrid:
                false,

            zeroline:
                false,
        },

        yaxis: {
            visible:
                false,

            range: [
                -0.5,
                0.5,
            ],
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
        traces,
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