import {
    $
} from "../utils/dom.js";


/**
 * Renders token-level pitch information using Plotly.
 *
 * The mean F0 is displayed at the temporal midpoint of each token.
 * Minimum and maximum F0 values are represented using asymmetric
 * vertical error bars.
 *
 * @param {Object} prosodyDocument - ProsodyDocument returned by the API.
 */
export function renderPitchChart(
    prosodyDocument
) {
    const container =
        $("#pitch-chart");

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

    const tokens =
        prosodyDocument.tokens ?? [];

    const points =
        buildPitchPoints(
            tokens
        );

    if (!points.length) {
        container.textContent =
            "No pitch information available.";

        return;
    }

    const x =
        points.map(
            point =>
                point.time
        );

    const y =
        points.map(
            point =>
                point.mean
        );

    const labels =
        points.map(
            point =>
                point.text
        );

    const errorPlus =
        points.map(
            point =>
                Math.max(
                    0,
                    point.max -
                    point.mean
                )
        );

    const errorMinus =
        points.map(
            point =>
                Math.max(
                    0,
                    point.mean -
                    point.min
                )
        );

    const customData =
        points.map(
            point => [
                point.text,
                point.start,
                point.end,
                point.min,
                point.max,
            ]
        );

    const trace = {
        type: "scatter",
        mode: "lines+markers",

        x,
        y,

        customdata:
            customData,

        error_y: {
            type: "data",
            symmetric: false,
            array: errorPlus,
            arrayminus: errorMinus,
            visible: true,
        },

        hovertemplate:
            "<b>%{customdata[0]}</b><br>" +
            "Time: %{x:.3f} s<br>" +
            "Start: %{customdata[1]:.3f} s<br>" +
            "End: %{customdata[2]:.3f} s<br>" +
            "Mean F0: %{y:.2f} Hz<br>" +
            "Min F0: %{customdata[3]:.2f} Hz<br>" +
            "Max F0: %{customdata[4]:.2f} Hz" +
            "<extra></extra>",
    };

    const layout = {
        autosize: true,

        margin: {
            top: 20,
            right: 30,
            bottom: 100,
            left: 60,
        },

        xaxis: {
            title: {
                text: "Time",
            },

            tickmode: "array",
            tickvals: x,
            ticktext: labels,
            tickangle: -35,

            zeroline: false,
        },

        yaxis: {
            title: {
                text: "F0 (Hz)",
            },

            rangemode: "tozero",
            zeroline: false,
        },

        hovermode:
            "closest",

        showlegend:
            false,
    };

    const config = {
        responsive: true,

        displaylogo: false,

        modeBarButtonsToRemove: [
            "lasso2d",
            "select2d",
        ],
    };

    Plotly.newPlot(
        container,
        [trace],
        layout,
        config
    );
}


/**
 * Extracts valid token-level pitch observations.
 *
 * @param {Object[]} tokens - Prosody tokens.
 * @returns {Object[]}
 */
function buildPitchPoints(tokens) {
    const points = [];

    for (const token of tokens) {
        const start =
            Number(token.start);

        const end =
            Number(token.end);

        const mean =
            Number(
                token.raw?.f0_mean
            );

        const min =
            Number(
                token.raw?.f0_min
            );

        const max =
            Number(
                token.raw?.f0_max
            );

        if (
            !Number.isFinite(start) ||
            !Number.isFinite(end) ||
            !Number.isFinite(mean)
        ) {
            continue;
        }

        const safeMin =
            Number.isFinite(min)
                ? min
                : mean;

        const safeMax =
            Number.isFinite(max)
                ? max
                : mean;

        points.push({
            text:
                token.text ?? "",

            start,
            end,

            time:
                start +
                (
                    end -
                    start
                ) / 2,

            mean,

            min:
                Math.min(
                    safeMin,
                    mean
                ),

            max:
                Math.max(
                    safeMax,
                    mean
                ),
        });
    }

    return points;
}