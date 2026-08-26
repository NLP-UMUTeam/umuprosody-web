import {
    config
} from "./config.js";

import {
    $,
} from "./utils/dom.js";


export async function analyzeAudio({
    audio,
    filename,
    transcription = null,
}) {
    const formData =
        new FormData();

    const language =
        $("#analysis-language")?.value ??
        "es";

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