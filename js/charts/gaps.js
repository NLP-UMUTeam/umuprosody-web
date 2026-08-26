import {
    $
} from "../utils/dom.js";

import {
    setWaveformTime
} from "../audio/waveform.js";


export function renderGapScatter(
    prosodyDocument,
    {
        onGapSelected = null,
    } = {}
) {
    const container =
        $("#gap-scatter-chart");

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

    const gaps =
        (prosodyDocument.gaps ?? [])
            .map(
                (gap, index) => {
                    const start =
                        toFiniteNumber(
                            gap.start
                        );

                    const end =
                        toFiniteNumber(
                            gap.end
                        );

                    const speechRatio =
                        toFiniteNumber(
                            gap.speech_ratio
                        );

                    if (
                        start === null ||
                        end === null ||
                        speechRatio === null
                    ) {
                        return null;
                    }

                    return {
                        index,

                        gap,

                        start,

                        end,

                        duration:
                            Math.max(
                                0,
                                end - start
                            ),

                        speechRatio:
                            speechRatio * 100,

                        voicedRatio:
                            toFiniteNumber(
                                gap.raw
                                    ?.voiced_ratio
                            ),

                        energy:
                            toFiniteNumber(
                                gap.raw
                                    ?.energy
                            ),

                        kind:
                            humanizeGapKind(
                                gap.kind
                            ),

                        leftWord:
                            gap.left_word ??
                            "—",

                        rightWord:
                            gap.right_word ??
                            "—",
                    };
                }
            )
            .filter(
                point =>
                    point !== null
            );

    if (!gaps.length) {
        container.textContent =
            "No gap data available.";

        return;
    }

    const trace = {
        type:
            "scatter",

        mode:
            "markers",

        x:
            gaps.map(
                point =>
                    point.duration
            ),

        y:
            gaps.map(
                point =>
                    point.speechRatio
            ),

        marker: {
            size: 11,
        },

        customdata:
            gaps.map(
                point => [
                    point.index,
                    point.kind,
                    point.leftWord,
                    point.rightWord,
                    point.start,
                    point.end,
                    point.voicedRatio === null
                        ? null
                        : point.voicedRatio * 100,
                    point.energy,
                ]
            ),

        hovertemplate:
            "<b>%{customdata[1]}</b><br>" +
            "%{customdata[2]} → %{customdata[3]}<br>" +
            "Duration: %{x:.3f} s<br>" +
            "Speech ratio: %{y:.1f}%<br>" +
            "Voiced ratio: %{customdata[6]:.1f}%<br>" +
            "Energy: %{customdata[7]:.4f}<br>" +
            "Time: %{customdata[4]:.3f}–%{customdata[5]:.3f} s" +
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
                    "Gap duration (s)",
            },

            rangemode:
                "tozero",

            zeroline:
                false,
        },

        yaxis: {
            title: {
                text:
                    "Speech ratio (%)",
            },

            range: [
                0,
                105,
            ],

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
    ).then(
        () => {
            container.on(
                "plotly_click",
                event => {
                    const point =
                        event.points?.[0];

                    const gapIndex =
                        Number(
                            point
                                ?.customdata
                                ?.[0]
                        );

                    const gap =
                        prosodyDocument
                            .gaps
                            ?.[gapIndex];

                    if (!gap) {
                        return;
                    }

                    setWaveformTime(
                        gap.start
                    );

                    if (
                        typeof onGapSelected ===
                        "function"
                    ) {
                        onGapSelected(
                            gap,
                            gapIndex
                        );
                    }
                }
            );
        }
    );
}


function humanizeGapKind(
    kind
) {
    if (!kind) {
        return "Gap";
    }

    return kind
        .replaceAll(
            "_",
            " "
        )
        .replace(
            /\b\w/g,
            character =>
                character.toUpperCase()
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