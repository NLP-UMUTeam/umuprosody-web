import { $ } from "../utils/dom.js";
import { loadTemplate } from "../utils/template.js";
import { getSpeakerColor } from "../utils/speakers.js";

let currentDocument = null;

const METRICS = {
    f0_mean: { key: "f0_mean", label: "Mean F0 (Hz)", decimals: 2 },
    energy: { key: "energy", label: "Mean energy", decimals: 3 },
    duration: { key: "duration", label: "Mean word duration (s)", decimals: 3 },
};

export async function render(analysis) {
    cleanup();

    const container = $("#analysis-view");
    if (!container) return;

    const template = await loadTemplate("templates/speakers.html");
    container.innerHTML = template;

    const documentData = analysis?.document;
    const summary = documentData?.summary?.speakers;
    const items = summary?.items;
    const speakers = items && typeof items === "object"
        ? Object.keys(items).sort()
        : [];

    if (!speakers.length) {
        const empty = $("#speakers-empty");
        empty.textContent = documentData?.diarization == null
            ? "No speaker diarization available. Enable speaker diarization and analyze audio."
            : "Diarization is available, but no speaker statistics were found in this analysis.";
        empty.classList.remove("hidden");
        return;
    }

    currentDocument = documentData;
    $("#speakers-content").classList.remove("hidden");

    const ratio = summary.min_speaker_ratio;
    $("#speakers-method").textContent =
        `Minimum overlap: ${formatPercent(ratio)} · ${summary.method ?? "word-level"}`;

    renderSummary(speakers, items);

    const metricSelect = $("#speakers-metric");
    const speakerSelect = $("#speakers-select");

    for (const id of speakers) {
        const option = document.createElement("option");
        option.value = id;
        option.textContent = id;
        speakerSelect.appendChild(option);
    }

    metricSelect.addEventListener("change", () => {
        renderChart(speakers, items, metricSelect.value);
    });
    speakerSelect.addEventListener("change", () => {
        renderTokens(speakerSelect.value);
    });

    renderChart(speakers, items, metricSelect.value);
    renderTokens(speakerSelect.value);
}

function renderSummary(speakers, items) {
    const body = $("#speakers-summary-body");
    body.replaceChildren();

    for (const id of speakers) {
        const item = items[id];
        const row = document.createElement("tr");

        const speakerCell = document.createElement("th");
        speakerCell.scope = "row";
        const dot = document.createElement("span");
        dot.className = "speakers-dot";
        dot.style.backgroundColor = getSpeakerColor(id);
        speakerCell.append(dot, document.createTextNode(id));
        row.appendChild(speakerCell);

        [
            item.used_token_count,
            item.excluded_token_count,
            item.acoustic?.f0_mean?.mean,
            item.acoustic?.f0_mean?.std,
            item.acoustic?.energy?.mean,
            item.acoustic?.duration?.mean,
        ].forEach((value, index) => addCell(row, formatNumber(value, index < 2 ? 0 : index < 4 ? 2 : 3)));
        body.appendChild(row);
    }
}

function renderChart(speakers, items, metricName) {
    const metric = METRICS[metricName] ?? METRICS.f0_mean;
    const chart = $("#speakers-chart");
    chart.replaceChildren();
    chart.setAttribute("aria-label", metric.label + " by speaker");

    const values = speakers.map(id => items[id]?.acoustic?.[metric.key]?.mean);
    const finiteValues = values.filter(value => typeof value === "number" && Number.isFinite(value));
    const max = Math.max(0, ...finiteValues);

    speakers.forEach((id, index) => {
        const value = values[index];
        const barRow = document.createElement("div");
        barRow.className = "speakers-bar-row";

        const name = document.createElement("span");
        name.className = "speakers-bar-name";
        name.textContent = id;

        const track = document.createElement("div");
        track.className = "speakers-bar-track";
        const fill = document.createElement("div");
        fill.className = "speakers-bar-fill";
        fill.style.backgroundColor = getSpeakerColor(id);
        fill.style.width = typeof value === "number" && Number.isFinite(value) && max > 0
            ? `${Math.max(0, value) / max * 100}%`
            : "0%";
        track.appendChild(fill);

        const label = document.createElement("span");
        label.className = "speakers-bar-value";
        label.textContent = formatNumber(value, metric.decimals);
        barRow.append(name, track, label);
        chart.appendChild(barRow);
    });
}

function renderTokens(speakerId) {
    const tokens = currentDocument?.tokens ?? [];
    const matches = tokens.filter(token => token.speaker?.id === speakerId);
    const used = matches.filter(token => token.feats?.speaker_normalized != null).length;

    $("#speakers-token-count").textContent = `${matches.length} attributed tokens · ${used} with speaker normalization`;
    const body = $("#speakers-tokens-body");
    body.replaceChildren();

    for (const token of matches) {
        const row = document.createElement("tr");
        const speakerNorm = token.feats?.speaker_normalized;
        if (!speakerNorm) row.classList.add("speakers-token-excluded");

        const time = token.start != null && token.end != null
            ? `${formatNumber(token.start, 2)}–${formatNumber(token.end, 2)}`
            : "—";
        const values = [
            token.text ?? "",
            time,
            formatPercent(token.speaker?.ratio),
            formatNumber(token.raw?.f0_mean, 2),
            formatNumber(token.normalized?.f0_z, 2),
            formatNumber(speakerNorm?.f0_z, 2),
            formatNumber(token.normalized?.energy_z, 2),
            formatNumber(speakerNorm?.energy_z, 2),
            formatNumber(token.normalized?.duration_z, 2),
            formatNumber(speakerNorm?.duration_z, 2),
        ];
        values.forEach(value => addCell(row, value));
        body.appendChild(row);
    }
}

function addCell(row, value) {
    const cell = document.createElement("td");
    cell.textContent = String(value);
    row.appendChild(cell);
}

function formatNumber(value, decimals = 2) {
    return typeof value === "number" && Number.isFinite(value)
        ? value.toFixed(decimals)
        : "—";
}

function formatPercent(value) {
    return typeof value === "number" && Number.isFinite(value)
        ? `${(value * 100).toFixed(1)}%`
        : "—";
}

export function cleanup() {
    currentDocument = null;
}
