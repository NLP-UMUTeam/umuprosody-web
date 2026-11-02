import {
    $
} from "../utils/dom.js";

import {
    loadTemplate
} from "../utils/template.js";

import {
    renderAlignmentCoverage
} from "../charts/alignment-coverage.js";


/**
 * Renders the overview view for the active analysis.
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
            "No analysis available.";

        return;
    }

    const template =
        await loadTemplate(
            "templates/overview.html"
        );

    container.innerHTML =
        template;

    populateOverview(
        analysis
    );

    renderAlignmentCoverage(
        analysis.document
    );

    renderAlignmentQualityMetrics(
        analysis.document
    );
	
	renderLinguisticMetrics(
		analysis.document
	);	
}


/**
 * Populates the overview template with analysis data.
 *
 * @param {Object} analysis - Active analysis.
 */
function populateOverview(
    analysis
) {
    const prosodyDocument =
        analysis.document;

    const tokens =
        prosodyDocument.tokens ?? [];

    const gaps =
        prosodyDocument.gaps ?? [];

    const duration =
        prosodyDocument.summary
            ?.recording
            ?.duration ?? 0;

    const tokenRate =
        duration > 0
            ? tokens.length / duration
            : null;

    const totalGapDuration =
        gaps.reduce(
            (total, gap) =>
                total +
                getGapDuration(gap),
            0
        );
        
        const diarization =
            prosodyDocument.diarization;

        const speakersMetric =
            $("#overview-speakers-metric");

        if (speakersMetric) {
            const hasDiarization =
                diarization?.speaker_count != null;

            speakersMetric.hidden =
                !hasDiarization;

            if (hasDiarization) {
                setText(
                    "#overview-speakers",
                    diarization.speaker_count
                );
            }
        }

    setText(
        "#overview-duration",
        formatSeconds(duration)
    );

    setText(
        "#overview-tokens",
        tokens.length
    );

    setText(
        "#overview-gaps",
        gaps.length
    );

    setText(
        "#overview-token-rate",
        formatNumber(
            tokenRate,
            2
        )
    );

    setText(
        "#overview-language",
        prosodyDocument.language
    );

    setText(
        "#overview-status",
        humanizeStatus(
            analysis.status
        )
    );

    setText(
        "#overview-audio",
        analysis.name
    );

    setText(
        "#overview-token-unit",
        prosodyDocument.token_unit
    );

    setText(
        "#overview-token-count",
        tokens.length
    );

    setText(
        "#overview-gap-count",
        gaps.length
    );

    setText(
        "#overview-gap-duration",
        formatSeconds(
            totalGapDuration
        )
    );
}


/**
 * Sets text content on an element.
 */
function setText(
    selector,
    value
) {
    const element =
        $(selector);

    if (!element) {
        return;
    }

    element.textContent =
        value ?? "—";
}


function getGapDuration(gap) {
    const duration =
        Number(gap.duration);

    if (
        Number.isFinite(duration)
    ) {
        return duration;
    }

    const start =
        Number(gap.start);

    const end =
        Number(gap.end);

    if (
        !Number.isFinite(start) ||
        !Number.isFinite(end)
    ) {
        return 0;
    }

    return Math.max(
        0,
        end - start
    );
}


function formatSeconds(value) {
    const number =
        Number(value);

    if (!Number.isFinite(number)) {
        return "—";
    }

    return `${number.toFixed(2)} s`;
}


function formatNumber(
    value,
    decimals = 2
) {
    const number =
        Number(value);

    if (!Number.isFinite(number)) {
        return "—";
    }

    return number.toFixed(
        decimals
    );
}


function humanizeStatus(status) {
    switch (status) {
        case "ready":
            return "Ready";

        case "analyzing":
            return "Analyzing";

        case "error":
            return "Error";

        case "new":
            return "Not analyzed";

        default:
            return status ?? "—";
    }
}


function renderAlignmentQualityMetrics(
    prosodyDocument
) {
    const container =
        $("#alignment-quality-metrics");

    const template =
        $("#metric-template");

    if (
        !container ||
        !template
    ) {
        return;
    }

    const recording =
        prosodyDocument.summary
            ?.recording ?? {};

    const metrics = [
        {
            label:
                "Aligned energy",

            value:
                formatNumber(
                    recording.aligned_energy,
                    4
                ),
        },

        {
            label:
                "Unaligned energy",

            value:
                formatNumber(
                    recording.unaligned_energy,
                    4
                ),
        },

        {
            label:
                "Clipping",

            value:
                formatRatio(
                    recording.clipping_ratio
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

/**
 * Renders optional linguistic annotation metrics.
 */
function renderLinguisticMetrics(prosodyDocument) {
    const panel =
        $("#overview-linguistic-panel");

    if (!panel) {
        return;
    }

    const linguistic =
        prosodyDocument.summary?.linguistic;

    const hasLinguisticData =
        linguistic?.word_count != null &&
        linguistic?.pos_counts != null;

    panel.hidden =
        !hasLinguisticData;

    if (!hasLinguisticData) {
        return;
    }

    const categoryCount =
        Object.keys(
            linguistic.pos_counts
        ).length;

    setText(
        "#overview-linguistic-words",
        linguistic.word_count
    );

    setText(
        "#overview-linguistic-categories",
        categoryCount
    );

    setText(
        "#overview-content-words",
        formatCountRatio(
            linguistic.content_word_count,
            linguistic.content_word_ratio
        )
    );

    setText(
        "#overview-function-words",
        formatCountRatio(
            linguistic.function_word_count,
            linguistic.function_word_ratio
        )
    );
}


/**
 * Formats a count and its proportion.
 */
function formatCountRatio(count, ratio) {
    if (count == null) {
        return "—";
    }

    if (
        ratio == null ||
        !Number.isFinite(Number(ratio))
    ) {
        return String(count);
    }

    return (
        `${count} (` +
        `${(Number(ratio) * 100).toFixed(1)}%)`
    );
}