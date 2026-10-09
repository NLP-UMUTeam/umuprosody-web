console.log("UMUProsody app.js loaded - TEST 2026");

const API_BASE_URL = "/umuprosody-api";

let wavesurfer = null;
let mediaRecorder = null;
let recordedChunks = [];
let selectedAudio = null;
let selectedAudioName = null;

const audioFileInput =
    document.getElementById("audio-file");

const audioPreview =
    document.getElementById("audio-preview");

const audioPreviewContainer =
    document.getElementById(
        "audio-preview-container"
    );

const languageSelect =
    document.getElementById(
        "analysis-language"
    );

const posCheckbox =
    document.getElementById(
        "pos-enabled"
    );

const diarizationCheckbox =
    document.getElementById(
        "diarization-enabled"
    );

const transcriptionInput =
    document.getElementById("transcription");

const analyzeButton =
    document.getElementById("analyze-button");

const statusElement =
    document.getElementById("status");

const resultsElement =
    document.getElementById("results");

const resultTranscription =
    document.getElementById(
        "result-transcription"
    );

const kpiGrid =
    document.getElementById("kpi-grid");

const tokensContainer =
    document.getElementById("tokens");

const tokenInspector =
    document.getElementById(
        "token-inspector"
    );

const tokenDetails =
    document.getElementById(
        "token-details"
    );

const recordButton =
    document.getElementById("record-button");

const stopButton =
    document.getElementById("stop-button");

const recordingStatus =
    document.getElementById("recording-status");


audioFileInput.addEventListener(
    "change",
    handleAudioSelection
);

analyzeButton.addEventListener(
    "click",
    analyzeAudio
);

recordButton.addEventListener(
    "click",
    startRecording
);

stopButton.addEventListener(
    "click",
    stopRecording
);


async function startRecording() {
    try {
        const stream =
            await navigator.mediaDevices.getUserMedia({
                audio: true,
            });

        recordedChunks = [];

        mediaRecorder =
            new MediaRecorder(stream);

        mediaRecorder.addEventListener(
            "dataavailable",
            event => {
                if (event.data.size > 0) {
                    recordedChunks.push(
                        event.data
                    );
                }
            }
        );

        mediaRecorder.addEventListener(
            "stop",
            () => {
                handleRecordingFinished(
                    stream
                );
            }
        );

        mediaRecorder.start();

        recordButton.disabled = true;
        stopButton.disabled = false;

        recordingStatus.textContent =
            "Recording...";

    } catch (error) {
        console.error(
            "Microphone error:",
            error.name,
            error.message,
            error
        );

        recordingStatus.textContent =
            `Microphone error: ${error.name} - ${error.message}`;
    }
}


function stopRecording() {
    if (
        !mediaRecorder ||
        mediaRecorder.state === "inactive"
    ) {
        return;
    }

    mediaRecorder.stop();

    recordButton.disabled = false;
    stopButton.disabled = true;

    recordingStatus.textContent =
        "Recording completed.";
}


function handleRecordingFinished(stream) {
    const mimeType =
        mediaRecorder.mimeType ||
        "audio/webm";

    const blob =
        new Blob(
            recordedChunks,
            {
                type: mimeType,
            }
        );

    selectedAudio = blob;

    selectedAudioName =
        mimeType.includes("ogg")
            ? "recording.ogg"
            : "recording.webm";

    const objectUrl =
        URL.createObjectURL(blob);

    audioPreview.src =
        objectUrl;

    renderWaveform(objectUrl);

    audioPreviewContainer.classList.remove(
        "hidden"
    );

    for (const track of stream.getTracks()) {
        track.stop();
    }
}


function handleAudioSelection() {
    const file = audioFileInput.files[0];

    if (!file) {
        selectedAudio = null;
        selectedAudioName = null;

        audioPreviewContainer.classList.add(
            "hidden"
        );

        return;
    }

    selectedAudio = file;
    selectedAudioName = file.name;

    const objectUrl =
        URL.createObjectURL(file);

    audioPreview.src =
        objectUrl;

    renderWaveform(objectUrl);

    audioPreviewContainer.classList.remove(
        "hidden"
    );

    recordingStatus.textContent = "";

}


async function analyzeAudio() {
    
    if (!selectedAudio) {
        statusElement.textContent =
            "Please record or select an audio file.";

        return;
    }
    

    analyzeButton.disabled = true;
    resultsElement.classList.add("hidden");

    statusElement.textContent =
        "Analyzing audio...";

    const formData = new FormData();

    formData.append(
        "audio",
        selectedAudio,
        selectedAudioName || "audio.webm"
    );
    
    formData.append(
        "language",
        languageSelect.value
    );
    
    formData.append( 
        "pos",
        posCheckbox.checked ? "true" : "false"
    );

    formData.append(
        "diarization",
        diarizationCheckbox.checked ? "true" : "false"
    );


    const transcription =
        transcriptionInput.value.trim();

    if (transcription) {
        formData.append(
            "transcription",
            transcription
        );
    }

    console.log(
        "Form data:",
        Object.fromEntries(formData.entries())
    );

    try {
        const response = await fetch(
            `${API_BASE_URL}/analyze`,
            {
                method: "POST",
                body: formData,
            }
        );

        if (!response.ok) {
            const error = await response.json();

            throw new Error(
                error.detail ||
                "Analysis failed"
            );
        }

        const document = await response.json();

        renderResults(document);

        statusElement.textContent =
            "Analysis completed.";

    } catch (error) {
        console.error(error);

        statusElement.textContent =
            `Error: ${error.message}`;

    } finally {
        analyzeButton.disabled = false;
    }
}


function renderResults(prosodyDocument) {
    resultTranscription.textContent =
        prosodyDocument.transcription;

    renderKpis(prosodyDocument);
    renderTokens(prosodyDocument.tokens);
    renderPitchChart(prosodyDocument.tokens);
    renderProsodicProfile(prosodyDocument);

    resultsElement.classList.remove(
        "hidden"
    );
}


function renderKpis(prosodyDocument) {
    kpiGrid.innerHTML = "";

    const summary = prosodyDocument.summary;

    const kpis = [
        {
            label: "Speech rate",
            value: formatNumber(
                summary.rhythm?.speech_rate
            ),
            unit: "words/s",
        },
        {
            label: "Articulation rate",
            value: formatNumber(
                summary.rhythm?.articulation_rate
            ),
            unit: "words/s",
        },
        {
            label: "Mean F0",
            value: formatNumber(
                summary.acoustic?.mean_f0
            ),
            unit: "Hz",
        },
        {
            label: "F0 standard deviation",
            value: formatNumber(
                summary.acoustic?.std_f0
            ),
            unit: "Hz",
        },
        {
            label: "F0 range",
            value: formatNumber(
                summary.acoustic?.pitch_range
            ),
            unit: "Hz",
        },
        {
            label: "Mean HNR",
            value: formatNumber(
                summary.voice_quality?.mean_hnr
            ),
            unit: "dB",
        },
        {
            label: "Jitter",
            value: formatPercentage(
                summary.voice_quality?.jitter_local
            ),
            unit: "",
        },
        {
            label: "Shimmer",
            value: formatPercentage(
                summary.voice_quality?.shimmer_local
            ),
            unit: "",
        },
    ];

    for (const kpi of kpis) {
        const element =
            documentCreateKpi(kpi);

        kpiGrid.appendChild(element);
    }
}


function documentCreateKpi(kpi) {
    const element =
        document.createElement("div");

    element.className = "kpi";

    const label =
        document.createElement("span");

    label.className = "kpi-label";
    label.textContent = kpi.label;

    const value =
        document.createElement("span");

    value.className = "kpi-value";

    value.textContent =
        kpi.unit
            ? `${kpi.value} ${kpi.unit}`
            : kpi.value;

    element.appendChild(label);
    element.appendChild(value);

    return element;
}


function renderTokens(tokens) {
    tokensContainer.innerHTML = "";

    tokenInspector.classList.add(
        "hidden"
    );

    for (const token of tokens) {
        const element =
            document.createElement("button");

        element.className = "token";
        element.type = "button";
        element.textContent = token.text;

        element.title =
            `${token.start.toFixed(2)} – ` +
            `${token.end.toFixed(2)} s`;

        element.addEventListener(
            "click",
            () => {
                document
                    .querySelectorAll(".token")
                    .forEach((item) => {
                        item.classList.remove(
                            "active"
                        );
                    });

                element.classList.add(
                    "active"
                );

                renderTokenDetails(token);
            }
        );

        tokensContainer.appendChild(
            element
        );
    }
}

function renderTokenDetails(token) {
    const raw = token.raw || {};
    const symbolic = token.symbolic || {};
    const linguistic =
        token.linguistic || {};

    tokenDetails.innerHTML = "";

    const title =
        document.createElement("h3");

    title.textContent = token.text;

    tokenDetails.appendChild(title);

    const timing =
        document.createElement("p");

    timing.textContent =
        `${formatNumber(token.start)} – ` +
        `${formatNumber(token.end)} s`;

    tokenDetails.appendChild(timing);

    const grid =
        document.createElement("div");

    grid.className =
        "token-details-grid";

    const values = [
        {
            label: "Duration",
            value: formatNumber(
                raw.duration
            ),
            unit: "s",
        },
        {
            label: "Mean F0",
            value: formatNumber(
                raw.f0_mean
            ),
            unit: "Hz",
        },
        {
            label: "Min F0",
            value: formatNumber(
                raw.f0_min
            ),
            unit: "Hz",
        },
        {
            label: "Max F0",
            value: formatNumber(
                raw.f0_max
            ),
            unit: "Hz",
        },
        {
            label: "F0 range",
            value: formatNumber(
                raw.f0_range
            ),
            unit: "Hz",
        },
        {
            label: "F0 slope",
            value: formatNumber(
                raw.f0_slope
            ),
            unit: "",
        },
        {
            label: "Energy",
            value: formatNumber(
                raw.energy
            ),
            unit: "",
        },
        {
            label: "Pitch",
            value: symbolic.Pitch,
            unit: "",
        },
        {
            label: "Energy level",
            value: symbolic.Energy,
            unit: "",
        },
        {
            label: "Duration class",
            value: symbolic.Dur,
            unit: "",
        },
        {
            label: "Contour",
            value: symbolic.Contour,
            unit: "",
        },
        {
            label: "Prominence",
            value: symbolic.Prom,
            unit: "",
        },
    ];

    for (const item of values) {
        grid.appendChild(
            createTokenDetail(item)
        );
    }

    tokenDetails.appendChild(grid);

    renderLinguisticInfo(
        linguistic
    );

    renderSyllables(
        raw.syllables,
        raw.prominent_syllable
    );

    tokenInspector.classList.remove(
        "hidden"
    );
}


function createTokenDetail(item) {
    const element =
        document.createElement("div");

    element.className =
        "token-detail";

    const label =
        document.createElement("span");

    label.className =
        "token-detail-label";

    label.textContent =
        item.label;

    const value =
        document.createElement("span");

    value.className =
        "token-detail-value";

    const cleanValue =
        item.value === null ||
        item.value === undefined
            ? "—"
            : item.value;

    value.textContent =
        item.unit && cleanValue !== "—"
            ? `${cleanValue} ${item.unit}`
            : cleanValue;

    element.appendChild(label);
    element.appendChild(value);

    return element;
}


function renderLinguisticInfo(linguistic) {
    if (
        !linguistic ||
        Object.keys(linguistic).length === 0
    ) {
        return;
    }

    const heading =
        document.createElement("h3");

    heading.textContent =
        "Linguistic information";

    tokenDetails.appendChild(
        heading
    );

    const grid =
        document.createElement("div");

    grid.className =
        "token-details-grid";

    for (
        const [key, value]
        of Object.entries(linguistic)
    ) {
        grid.appendChild(
            createTokenDetail({
                label: formatLabel(key),
                value: value,
                unit: "",
            })
        );
    }

    tokenDetails.appendChild(grid);
}


function renderSyllables(
    syllables,
    prominentIndex
) {
    if (
        !Array.isArray(syllables) ||
        syllables.length === 0
    ) {
        return;
    }

    const heading =
        document.createElement("h3");

    heading.textContent =
        "Syllables";

    tokenDetails.appendChild(
        heading
    );

    const container =
        document.createElement("div");

    container.className =
        "syllables";

    syllables.forEach(
        (syllable, index) => {
            const element =
                document.createElement("div");

            element.className =
                "syllable";

            if (
                index === prominentIndex
            ) {
                element.classList.add(
                    "prominent"
                );
            }

            element.textContent =
                syllable.text;

            element.title =
                `${formatNumber(
                    syllable.start
                )} – ${formatNumber(
                    syllable.end
                )} s`;

            container.appendChild(
                element
            );
        }
    );

    tokenDetails.appendChild(
        container
    );
}


function formatLabel(value) {
    return value
        .replaceAll("_", " ")
        .replace(
            /\b\w/g,
            character =>
                character.toUpperCase()
        );
}

function formatNumber(value) {
    if (
        value === null ||
        value === undefined
    ) {
        return "—";
    }

    return Number(value).toFixed(2);
}


function formatPercentage(value) {
    if (
        value === null ||
        value === undefined
    ) {
        return "—";
    }

    return `${(value * 100).toFixed(2)}%`;
}


function renderPitchChart(tokens) {
    const validTokens = tokens.filter(
        token =>
            token.raw &&
            token.raw.f0_mean !== null &&
            token.raw.f0_mean !== undefined &&
            token.raw.f0_min !== null &&
            token.raw.f0_min !== undefined &&
            token.raw.f0_max !== null &&
            token.raw.f0_max !== undefined
    );

    const tokenCenters = validTokens.map(
        token => (token.start + token.end) / 2
    );

    const tokenLabels = validTokens.map(
        token => token.text
    );

    const times = validTokens.map(
        token => (token.start + token.end) / 2
    );

    const pitchMean = validTokens.map(
        token => token.raw.f0_mean
    );

    const pitchMin = validTokens.map(
        token => token.raw.f0_min
    );

    const pitchMax = validTokens.map(
        token => token.raw.f0_max
    );

    const labels = validTokens.map(
        token => token.text
    );

    const errorPlus = pitchMax.map(
        (max, index) =>
            max - pitchMean[index]
    );

    const errorMinus = pitchMean.map(
        (mean, index) =>
            mean - pitchMin[index]
    );

    const trace = {
        x: times,
        y: pitchMean,

        text: labels,

        mode: "lines+markers",
        type: "scatter",

        error_y: {
            type: "data",
            symmetric: false,
            array: errorPlus,
            arrayminus: errorMinus,
            visible: true,
        },

        customdata: validTokens.map(
            token => [
                token.raw.f0_min,
                token.raw.f0_max,
                token.start,
                token.end,
            ]
        ),

        hovertemplate:
            "<b>%{text}</b><br>" +
            "Time: %{x:.2f} s<br>" +
            "Mean F0: %{y:.2f} Hz<br>" +
            "Min F0: %{customdata[0]:.2f} Hz<br>" +
            "Max F0: %{customdata[1]:.2f} Hz<br>" +
            "Start: %{customdata[2]:.2f} s<br>" +
            "End: %{customdata[3]:.2f} s" +
            "<extra></extra>",
    };

    const layout = {
        margin: {
            l: 65,
            r: 25,
            t: 20,
            b: 90,
        },

        xaxis: {
            title: "Aligned tokens",
            tickmode: "array",
            tickvals: tokenCenters,
            ticktext: tokenLabels,
            tickangle: -35,
            showgrid: true,
            zeroline: false,
        },

        yaxis: {
            title: "F0 (Hz)",
        },

        hovermode: "closest",
    };

    Plotly.newPlot(
        "pitch-chart",
        [trace],
        layout,
        {
            responsive: true,
            displaylogo: false,
        }
    );
}


function renderProsodicProfile(prosodyDocument) {
    const container =
        document.getElementById(
            "prosodic-profile"
        );

    container.innerHTML = "";

    const bars =
        prosodyDocument.summary?.ascii?.bars;

    if (!bars) {
        container.innerHTML =
            "<p>No prosodic profile available.</p>";

        return;
    }

    const metrics = [
        {
            key: "pitch_complexity",
            label: "Pitch complexity",
        },
        {
            key: "energy_complexity",
            label: "Energy complexity",
        },
        {
            key: "duration_complexity",
            label: "Duration complexity",
        },
        {
            key: "contour_diversity",
            label: "Contour diversity",
        },
        {
            key: "pitch_motion",
            label: "Pitch motion",
        },
        {
            key: "energy_motion",
            label: "Energy motion",
        },
        {
            key: "inter_word_gap_ratio",
            label: "Inter-word gap ratio",
        },
    ];

    for (const metric of metrics) {
        const rawValue =
            bars[metric.key];

        if (!rawValue) {
            continue;
        }

        const value =
            extractPercentage(
                rawValue
            );

        const element =
            createProfileCard(
                metric.label,
                value
            );

        container.appendChild(
            element
        );
    }
}


function extractPercentage(value) {
    const match =
        String(value).match(
            /(\d+(?:\.\d+)?)%/
        );

    if (!match) {
        return null;
    }

    return Number(
        match[1]
    );
}


function createProfileCard(
    label,
    value
) {
    const element =
        document.createElement("div");

    element.className =
        "kpi profile-card";

    const labelElement =
        document.createElement("span");

    labelElement.className =
        "kpi-label";

    labelElement.textContent =
        label;

    const valueElement =
        document.createElement("span");

    valueElement.className =
        "kpi-value";

    valueElement.textContent =
        value === null
            ? "—"
            : `${value.toFixed(0)}%`;

    const bar =
        document.createElement("div");

    bar.className =
        "profile-bar";

    const fill =
        document.createElement("div");

    fill.className =
        "profile-bar-fill";

    if (value !== null) {
        fill.style.width =
            `${Math.min(
                100,
                Math.max(0, value)
            )}%`;
    }

    bar.appendChild(fill);

    element.appendChild(
        labelElement
    );

    element.appendChild(
        valueElement
    );

    element.appendChild(
        bar
    );

    return element;
}

function renderWaveform(audioUrl) {
    if (wavesurfer) {
        wavesurfer.destroy();
    }

    wavesurfer = WaveSurfer.create({
        container: "#waveform",
        height: 100,
        normalize: true,
        cursorWidth: 2,
    });

    wavesurfer.load(audioUrl);
}