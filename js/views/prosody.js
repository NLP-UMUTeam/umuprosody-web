import {
    $
} from "../utils/dom.js";

import {
    formatNumber,
    formatRatio
} from "../utils/format.js";

import {
    loadTemplate
} from "../utils/template.js";

import {
    renderProsodicProfile
} from "../charts/profile.js";

import {
    renderProsodyTimeseries
} from "../charts/prosody-timeseries.js";

import {
    renderLinguisticProsody
} from "../charts/linguistic-prosody.js";

import {
    renderSymbolicDistributions
} from "../charts/symbolic-distributions.js";

import {
    renderPitchEnergyScatter
} from "../charts/pitch-energy.js";

import {
    renderTemporalThirds
} from "../charts/temporal-thirds.js";

import {
    renderProsodicDistributions
} from "../charts/distributions.js";

import {
    renderAdvancedRhythmChart
} from "../charts/advanced-rhythm.js";

import {
    renderContourShape
} from "../charts/contour-shape.js";

/**
 * Renders the prosody view for the active analysis.
 *
 * @param {Object|null} analysis - Active analysis.
 */
export async function render(analysis) {
    const container =
        $("#analysis-view");

    if (!container) {
        return;
    }

    if (
        !analysis ||
        !analysis.document
    ) {
        container.textContent =
            "No prosodic analysis available.";

        return;
    }

    const template =
        await loadTemplate(
            "templates/prosody.html"
        );

    container.innerHTML =
        template;

    const prosodyDocument =
        analysis.document;

    renderAcousticMetrics(
        prosodyDocument
    );

    renderRhythmMetrics(
        prosodyDocument
    );

    renderProsodicProfile(
        prosodyDocument
    );

    renderSymbolicDistributions(
        prosodyDocument
    );

    renderProsodyTimeseries(
        prosodyDocument
    );

    renderPitchEnergyScatter(
        prosodyDocument
    );

    renderTemporalThirds(
        prosodyDocument
    );

    renderProsodicDistributions(
        prosodyDocument
    );

    renderVoiceQuality(
        prosodyDocument
    );

    renderAdvancedRhythmMetrics(
        prosodyDocument
    );

    renderAdvancedRhythmChart(
        prosodyDocument
    );

    renderDynamicsMetrics(
        prosodyDocument
    );

    renderContourShape(
        prosodyDocument
    );
	
	renderLinguisticProsody(
		prosodyDocument
	);	
}


/**
 * Renders document-level acoustic measurements.
 *
 * @param {Object} prosodyDocument - ProsodyDocument returned by the API.
 */
function renderAcousticMetrics(
    prosodyDocument
) {
    const container =
        $("#prosody-acoustic-metrics");

    const template =
        $("#metric-template");

    if (
        !container ||
        !template
    ) {
        return;
    }

    const acoustic =
        prosodyDocument.summary?.acoustic ?? {};

    const voiceQuality =
        prosodyDocument.summary?.voice_quality ?? {};

    const metrics = [
        {
            label: "Mean F0",
            value: acoustic.mean_f0,
            unit: "Hz",
            decimals: 2,
        },
        {
            label: "F0 standard deviation",
            value: acoustic.std_f0,
            unit: "Hz",
            decimals: 2,
        },
        {
            label: "Pitch range",
            value: acoustic.pitch_range,
            unit: "Hz",
            decimals: 2,
        },
        {
            label: "Mean energy",
            value: acoustic.mean_energy,
            decimals: 3,
        },
        {
            label: "Voicing ratio",
            value: voiceQuality.voicing_ratio,
            format: "ratio",
            decimals: 1,
        },
    ];

    for (const metric of metrics) {
        appendMetric(
            container,
            template,
            metric
        );
    }
}


/**
 * Renders rhythm and timing measurements.
 *
 * @param {Object} prosodyDocument - ProsodyDocument returned by the API.
 */
function renderRhythmMetrics(
    prosodyDocument
) {
    const container =
        $("#prosody-rhythm");

    const template =
        $("#property-template");

    if (
        !container ||
        !template
    ) {
        return;
    }

    const acoustic =
        prosodyDocument.summary?.acoustic ?? {};

    const rhythm =
        prosodyDocument.summary?.rhythm ?? {};

    const metrics = [
        {
            label: "Speech rate",
            value: rhythm.speech_rate,
            unit: "words/s",
            decimals: 2,
        },
        {
            label: "Articulation rate",
            value: rhythm.articulation_rate,
            unit: "words/s",
            decimals: 2,
        },
        {
            label: "Mean word duration",
            value: acoustic.mean_word_duration,
            unit: "s",
            decimals: 3,
        },
        {
            label: "Inter-word gaps",
            value: rhythm.inter_word_gap_count,
            decimals: 0,
        },
        {
            label: "Mean inter-word gap",
            value:
                rhythm.inter_word_gap_duration_mean,
            unit: "s",
            decimals: 3,
        },
        {
            label: "Inter-word gap ratio",
            value:
                rhythm.inter_word_gap_ratio,
            format: "ratio",
            decimals: 1,
        },
    ];

    for (const metric of metrics) {
        appendProperty(
            container,
            template,
            metric
        );
    }
}


/**
 * Appends one metric card to a metrics container.
 */
function appendMetric(
    container,
    template,
    metric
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
        formatMetricValue(
            metric.value,
            metric
        );

    container.appendChild(
        fragment
    );
}


/**
 * Appends one property/value pair.
 */
function appendProperty(
    container,
    template,
    metric
) {
    if (
        metric.value === null ||
        metric.value === undefined
    ) {
        return;
    }

    const fragment =
        template.content.cloneNode(
            true
        );

    const label =
        $("dt", fragment);

    const value =
        $("dd", fragment);

    label.textContent =
        metric.label;

    value.textContent =
        formatMetricValue(
            metric.value,
            metric
        );

    container.appendChild(
        fragment
    );
}


/**
 * Formats a numeric prosodic measurement.
 */
function formatMetricValue(
    value,
    {
        unit = "",
        format = null,
        decimals = 2,
    } = {}
) {
    const number =
        Number(value);

    if (!Number.isFinite(number)) {
        return "—";
    }

    if (format === "ratio") {
        return `${(
            number * 100
        ).toFixed(decimals)}%`;
    }

    const formatted =
        number.toFixed(
            decimals
        );

    return unit
        ? `${formatted} ${unit}`
        : formatted;
}


function renderVoiceQuality(
    prosodyDocument
) {
    const container =
        $("#voice-quality-metrics");

    const template =
        $("#metric-template");

    if (
        !container ||
        !template
    ) {
        return;
    }

    const voiceQuality =
        prosodyDocument.summary
            ?.voice_quality ?? {};

    const metrics = [
        {
            label:
                "Voicing ratio",

            value:
                formatRatio(
                    voiceQuality.voicing_ratio
                ),
        },

        {
            label:
                "Mean HNR",

            value:
                formatNumber(
                    voiceQuality.mean_hnr,
                    2,
                    "dB"
                ),
        },

        {
            label:
                "Local jitter",

            value:
                formatRatio(
                    voiceQuality.jitter_local
                ),
        },

        {
            label:
                "Local shimmer",

            value:
                formatRatio(
                    voiceQuality.shimmer_local
                ),
        },

        {
            label:
                "Shimmer",

            value:
                formatNumber(
                    voiceQuality.shimmer_local_db,
                    2,
                    "dB"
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

function renderAdvancedRhythmMetrics(
    prosodyDocument
) {
    const container =
        $("#advanced-rhythm-metrics");

    const template =
        $("#metric-template");

    if (
        !container ||
        !template
    ) {
        return;
    }

    const rhythm =
        prosodyDocument.summary
            ?.advanced_rhythm ?? {};

    const metrics = [
        {
            label:
                "Speech bursts",

            value:
                formatNumber(
                    rhythm.aligned_burst_count,
                    0
                ),
        },

        {
            label:
                "Mean burst duration",

            value:
                formatNumber(
                    rhythm.aligned_burst_duration_mean,
                    3,
                    "s"
                ),
        },

        {
            label:
                "Mean tokens per burst",

            value:
                formatNumber(
                    rhythm.aligned_burst_tokens_mean,
                    2
                ),
        },

        {
            label:
                "Rhythmic regularity",

            value:
                formatNumber(
                    rhythm.rhythmic_regularity,
                    3
                ),
        },

        {
            label:
                "Tempo variability",

            value:
                formatNumber(
                    rhythm.tempo_variability,
                    3
                ),
        },

        {
            label:
                "Mean inter-word gap",

            value:
                formatNumber(
                    rhythm.inter_word_gap_duration_mean,
                    3,
                    "s"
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

function renderDynamicsMetrics(
    prosodyDocument
) {
    const container =
        $("#dynamics-metrics");

    const template =
        $("#metric-template");

    if (
        !container ||
        !template
    ) {
        return;
    }

    const dynamics =
        prosodyDocument.summary
            ?.dynamics ?? {};

    const metrics = [
        {
            label:
                "Pitch direction changes",

            value:
                formatNumber(
                    dynamics.pitch_direction_changes,
                    0
                ),
        },

        {
            label:
                "Pitch change ratio",

            value:
                formatRatio(
                    dynamics.pitch_direction_change_ratio
                ),
        },

        {
            label:
                "Pitch mean abs. step",

            value:
                formatNumber(
                    dynamics.pitch_mean_abs_step,
                    2,
                    "Hz"
                ),
        },

        {
            label:
                "Energy direction changes",

            value:
                formatNumber(
                    dynamics.energy_direction_changes,
                    0
                ),
        },

        {
            label:
                "Energy change ratio",

            value:
                formatRatio(
                    dynamics.energy_direction_change_ratio
                ),
        },

        {
            label:
                "Energy mean abs. step",

            value:
                formatNumber(
                    dynamics.energy_mean_abs_step,
                    4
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