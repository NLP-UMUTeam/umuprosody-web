import {
    $
} from "../utils/dom.js";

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