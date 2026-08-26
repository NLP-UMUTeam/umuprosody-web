import {
    $
} from "../utils/dom.js";


/**
 * Renders temporally aligned pitch and energy charts.
 *
 * Both charts use token temporal midpoints as their x coordinates,
 * allowing direct comparison between acoustic dimensions.
 *
 * @param {Object} prosodyDocument - ProsodyDocument returned by the API.
 */
export function renderProsodyTimeseries(
    prosodyDocument
) {
    const pitchContainer =
        $("#pitch-timeseries-chart");

    const energyContainer =
        $("#energy-timeseries-chart");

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

    const points =
        buildTokenPoints(
            prosodyDocument.tokens ?? []
        );

    if (!points.length) {
        pitchContainer.textContent =
            "No temporal prosodic data available.";

        energyContainer.textContent =
            "No temporal prosodic data available.";

        return;
    }

    const timeline =
        buildTimelineConfiguration(
            points,
            prosodyDocument
        );

    renderPitchChart(
        pitchContainer,
        points,
        timeline
    );

    renderEnergyChart(
        energyContainer,
        points,
        timeline
    );
}


/**
 * Builds normalized token observations used by both charts.
 *
 * @param {Object[]} tokens - Prosody tokens.
 * @returns {Object[]}
 */
function buildTokenPoints(
    tokens
) {
    const points = [];

    tokens.forEach(
        (token, index) => {
            const start =
                Number(token.start);

            const end =
                Number(token.end);

            if (
                !Number.isFinite(start) ||
                !Number.isFinite(end)
            ) {
                return;
            }

            points.push({
                index,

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

                f0Mean:
                    toFiniteNumber(
                        token.raw?.f0_mean
                    ),

                f0Min:
                    toFiniteNumber(
                        token.raw?.f0_min
                    ),

                f0Max:
                    toFiniteNumber(
                        token.raw?.f0_max
                    ),

                energy:
                    toFiniteNumber(
                        token.raw?.energy
                    ),
            });
        }
    );

    return points;
}


/**
 * Creates the shared temporal axis configuration.
 */
function buildTimelineConfiguration(
    points,
    prosodyDocument
) {
    const recordingDuration =
        Number(
            prosodyDocument.summary
                ?.recording
                ?.duration
        );

    const fallbackDuration =
        Math.max(
            ...points.map(
                point =>
                    point.end
            )
        );

    const duration =
        Number.isFinite(
            recordingDuration
        )
            ? recordingDuration
            : fallbackDuration;

    const tickPoints =
        chooseTickPoints(
            points
        );

    return {
        range: [
            0,
            duration,
        ],

        tickvals:
            tickPoints.map(
                point =>
                    point.time
            ),

        ticktext:
            tickPoints.map(
                point =>
                    point.text
            ),
    };
}


/**
 * Renders mean F0 and its token-level min/max range.
 */
function renderPitchChart(
    container,
    points,
    timeline
) {
    const pitchPoints =
        points.filter(
            point =>
                point.f0Mean !== null
        );

    if (!pitchPoints.length) {
        container.textContent =
            "No pitch information available.";

        return;
    }

    const x =
        pitchPoints.map(
            point =>
                point.time
        );

    const y =
        pitchPoints.map(
            point =>
                point.f0Mean
        );

    const errorPlus =
        pitchPoints.map(
            point => {
                if (
                    point.f0Max === null
                ) {
                    return 0;
                }

                return Math.max(
                    0,
                    point.f0Max -
                    point.f0Mean
                );
            }
        );

    const errorMinus =
        pitchPoints.map(
            point => {
                if (
                    point.f0Min === null
                ) {
                    return 0;
                }

                return Math.max(
                    0,
                    point.f0Mean -
                    point.f0Min
                );
            }
        );

    const customData =
        pitchPoints.map(
            point => [
                point.text,
                point.start,
                point.end,
                point.f0Min,
                point.f0Max,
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

            array:
                errorPlus,

            arrayminus:
                errorMinus,

            visible:
                true,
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

    Plotly.newPlot(
        container,
        [
            trace,
        ],
        createLayout(
            timeline,
            "F0 (Hz)"
        ),
        createPlotConfig()
    );
}


/**
 * Renders token-level energy over time.
 */
function renderEnergyChart(
    container,
    points,
    timeline
) {
    const energyPoints =
        points.filter(
            point =>
                point.energy !== null
        );

    if (!energyPoints.length) {
        container.textContent =
            "No energy information available.";

        return;
    }

    const customData =
        energyPoints.map(
            point => [
                point.text,
                point.start,
                point.end,
            ]
        );

    const trace = {
        type: "scatter",

        mode: "lines+markers",

        x:
            energyPoints.map(
                point =>
                    point.time
            ),

        y:
            energyPoints.map(
                point =>
                    point.energy
            ),

        customdata:
            customData,

        hovertemplate:
            "<b>%{customdata[0]}</b><br>" +
            "Time: %{x:.3f} s<br>" +
            "Start: %{customdata[1]:.3f} s<br>" +
            "End: %{customdata[2]:.3f} s<br>" +
            "Energy: %{y:.4f}" +
            "<extra></extra>",
    };

    Plotly.newPlot(
        container,
        [
            trace,
        ],
        createLayout(
            timeline,
            "Energy"
        ),
        createPlotConfig()
    );
}


/**
 * Creates the common Plotly layout.
 */
function createLayout(
    timeline,
    yAxisTitle
) {
    return {
        autosize: true,

        margin: {
            top: 15,
            right: 25,
            bottom: 90,
            left: 70,
        },

        xaxis: {
            title: {
                text: "Time",
            },

            range:
                timeline.range,

            tickmode:
                "array",

            tickvals:
                timeline.tickvals,

            ticktext:
                timeline.ticktext,

            tickangle:
                -35,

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


/**
 * Creates shared Plotly configuration.
 */
function createPlotConfig() {
    return {
        responsive: true,

        displaylogo:
            false,

        modeBarButtonsToRemove: [
            "lasso2d",
            "select2d",
        ],
    };
}


/**
 * Reduces x-axis labels for long utterances while preserving
 * the actual temporal positions of all data points.
 *
 * @param {Object[]} points - Temporal token observations.
 * @returns {Object[]}
 */
function chooseTickPoints(
    points
) {
    const maxLabels = 18;

    if (
        points.length <=
        maxLabels
    ) {
        return points;
    }

    const step =
        Math.ceil(
            points.length /
            maxLabels
        );

    return points.filter(
        (
            point,
            index
        ) =>
            index % step === 0 ||
            index ===
                points.length - 1
    );
}


/**
 * Converts a value to a finite number or null.
 */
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

    return Number.isFinite(number)
        ? number
        : null;
}