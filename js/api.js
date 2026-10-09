import {
    config
} from "./config.js";

import {
    $,
} from "./utils/dom.js";


export async function analyzeAudio({
    audio,
    filename,
    transcription,
    language = "es",
    pos = false,
    diarization = false,
}) {
    const formData =
        new FormData();

    formData.append(
        "audio",
        audio,
        filename,
     );

    formData.append(
        "language",
        language
    );

    if (transcription) {
        formData.append(
            "transcription",
            transcription
        );
    }

    formData.append(
        "pos",
        String(pos)
    );

    formData.append(
        "diarization",
        String(diarization)
    );

    const response =
        await fetch(
            `${config.apiBaseUrl}/analyze`,
            {
                method: "POST",
                body: formData,
            }
        );

    let data = null;

    try {
        data =
            await response.json(); 
    } catch {
        data = null;
    }

    if (!response.ok) {
        throw new Error(
            data?.detail ||
            `Analysis failed (${response.status})`
        );
    }

    return data;
}