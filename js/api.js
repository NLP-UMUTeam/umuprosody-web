import {
    config
} from "./config.js";


export async function analyzeAudio({
    audio,
    filename,
    transcription = null,
}) {
    const formData =
        new FormData();

    formData.append(
        "audio",
        audio,
        filename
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