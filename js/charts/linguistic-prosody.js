
import {
    $
} from "../utils/dom.js";

const POS_CATEGORIES = [
    ["noun", "NOUN"],
    ["verb", "VERB"],
    ["adj", "ADJ"],
    ["adv", "ADV"],
];

const METRICS = {
    duration: {
        suffix: "_duration_mean",
        unit: "s",
        decimals: 3,
    },
    f0: {
        suffix: "_f0_mean",
        unit: "Hz",
        decimals: 2,
    },
    energy: {
        suffix: "_energy_mean",
        unit: "",
        decimals: 3,
    },
};

/**
 * Renders optional linguistic-prosodic analysis.
 */
export function renderLinguisticProsody(document) {
    const panel =
        $("#linguistic-prosody-panel");

    if (!panel) {
        return;
    }

    const summary =
        document.summary?.linguistic_prosody;

    const available =
        summary &&
        (
            summary.content_token_count != null ||
            POS_CATEGORIES.some(
                ([key]) =>
                    summary[`${key}_token_count`] != null
            )
        );

    panel.hidden = !available;

    if (!available) {
        return;
    }

    renderWordGroups(summary);

    const select =
        $("#linguistic-prosody-metric");

    const update = () => {
        renderPosChart(
            summary,
            select?.value ?? "duration"
        );
    };

    select?.addEventListener("change", update);

    update();
}

function renderWordGroups(summary) {
    const container =
        $("#linguistic-word-groups");

    if (!container) {
        return;
    }

    container.replaceChildren();

    for (const [key, label] of [
        ["content", "Content words"],
        ["function", "Function words"],
    ]) {
        const count =
            summary[`${key}_token_count`];

        if (count == null) {
            continue;
        }

        const card =
            document.createElement("article");

        card.className =
            "metric linguistic-group";

        const title =
            document.createElement("strong");

        title.textContent = label;

        const quantity =
            document.createElement("div");

        quantity.className = "metric-value";
        quantity.textContent = count;

        card.append(title, quantity);

        for (const [name, metric] of [
            ["Duration", METRICS.duration],
            ["Pitch", METRICS.f0],
            ["Energy", METRICS.energy],
        ]) {
            const keyName =
                `${key}${metric.suffix}`;

            const row =
                document.createElement("p");

            row.className = "text-muted";

            row.textContent =
                `${name}: ${formatValue(
                    summary[keyName],
                    metric
                )}`;

            card.appendChild(row);
        }

        container.appendChild(card);
    }
}

function renderPosChart(summary, metricKey) {
    const container =
        $("#linguistic-pos-chart");

    const metric =
        METRICS[metricKey];

    if (!container || !metric) {
        return;
    }

    container.replaceChildren();

    const rows = POS_CATEGORIES
        .map(([key, label]) => ({
            label,
            count: summary[`${key}_token_count`],
            value: summary[`${key}${metric.suffix}`],
        }))
        .filter(item =>
            item.count > 0 &&
            item.value != null &&
            Number.isFinite(Number(item.value))
        );

    if (!rows.length) {
        container.textContent =
            "No PoS statistics available.";
        return;
    }

    const maxValue =
        Math.max(...rows.map(item => Number(item.value)));

    for (const item of rows) {
        const row =
            document.createElement("div");

        row.className =
            "linguistic-pos-row";

        const label =
            document.createElement("span");

        label.className =
            "linguistic-pos-label";

        label.textContent =
            `${item.label} (n=${item.count})`;

        const track =
            document.createElement("div");

        track.className =
            "linguistic-pos-track";

        const bar =
            document.createElement("div");

        bar.className =
            "linguistic-pos-bar";

        const percentage =
            maxValue > 0
                ? Math.max(0, Number(item.value)) /
                    maxValue * 100
                : 0;

        bar.style.width =
            `${percentage}%`;

        track.appendChild(bar);

        const value =
            document.createElement("span");

        value.className =
            "linguistic-pos-value";

        value.textContent =
            formatValue(item.value, metric);

        row.append(label, track, value);
        container.appendChild(row);
    }
}

function formatValue(value, metric) {
    if (
        value == null ||
        !Number.isFinite(Number(value))
    ) {
        return "—";
    }

    const formatted =
        Number(value).toFixed(metric.decimals);

    return metric.unit
        ? `${formatted} ${metric.unit}`
        : formatted;
}
