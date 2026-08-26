import {
    $
} from "../utils/dom.js";

import {
    setWaveformTime
} from "../audio/waveform.js";


export function renderPitchEnergyScatter(
    prosodyDocument
) {
    const container =
        $("#pitch-energy-chart");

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
        tokens
            .map(
                (token, index) => {
                    const f0 =
                        toFiniteNumber(
                            token.raw?.f0_mean
                        );

                    const energy =
                        toFiniteNumber(
                            token.raw?.energy
                        );

                    const duration =
                        toFiniteNumber(
                            token.raw?.duration
                        );

                    if (
                        f0 === null ||
                        energy === null
                    ) {
                        return null;
                    }

                    return {
                        index,
                        text:
                            token.text ?? "",
                        f0,
                        energy,
                        duration,
                        start:
                            toFiniteNumber(
                                token.start
                            ),
                        end:
                            toFiniteNumber(
                                token.end
                            ),
                        pitch:
                            token.symbolic
                                ?.Pitch ?? "—",
                        energyClass:
                            token.symbolic
                                ?.Energy ?? "—",
                        prominence:
                            token.symbolic
                                ?.Prom ?? "—",
                    };
                }
            )
            .filter(
                point =>
                    point !== null
            );

    if (!points.length) {
        container.textContent =
            "No pitch and energy data available.";

        return;
    }

    const trace = {
        type:
            "scatter",

        mode:
            "markers",

        x:
            points.map(
                point =>
                    point.f0
            ),

        y:
            points.map(
                point =>
                    point.energy
            ),

        customdata:
            points.map(
                point => [
                    point.text,
                    point.start,
                    point.end,
                    point.duration,
                    point.pitch,
                    point.energyClass,
                    point.prominence,
                    point.index,
                ]
            ),

        marker: {
            size: 10,
        },

        hovertemplate:
            "<b>%{customdata[0]}</b><br>" +
            "F0: %{x:.2f} Hz<br>" +
            "Energy: %{y:.4f}<br>" +
            "Duration: %{customdata[3]:.3f} s<br>" +
            "Pitch: %{customdata[4]}<br>" +
            "Energy level: %{customdata[5]}<br>" +
            "Prominence: %{customdata[6]}<br>" +
            "Time: %{customdata[1]:.3f}–%{customdata[2]:.3f} s" +
            "<extra></extra>",
    };

    const layout = {
        autosize:
            true,

        margin: {
            top: 20,
            right: 25,
            bottom: 65,
            left: 75,
        },

        xaxis: {
            title: {
                text:
                    "Mean F0 (Hz)",
            },

            zeroline:
                false,
        },

        yaxis: {
            title: {
                text:
                    "Energy",
            },

            zeroline:
                false,
        },

        hovermode:
            "closest",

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
    ).then(() => {
        container.on(
            "plotly_click",
            event => {
                const point =
                    event.points?.[0];

                const start =
                    Number(
                        point
                            ?.customdata
                            ?.[1]
                    );

                if (
                    Number.isFinite(start)
                ) {
                    setWaveformTime(
                        start
                    );
                }
            }
        );
    });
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

    return Number.isFinite(number)
        ? number
        : null;
}