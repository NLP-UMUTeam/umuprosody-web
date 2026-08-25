import {
    $
} from "../utils/dom.js";

import {
    createAnalysis,
} from "../state.js";


export function bindAudioUpload({
    onAudioSelected = null,
} = {}) {
    const input =
        $("#audio-file");

    if (!input) {
        return;
    }

    input.addEventListener(
        "change",
        event => {
            handleAudioSelection(
                event,
                onAudioSelected
            );
        }
    );
}


function handleAudioSelection(
    event,
    onAudioSelected
) {
    const input =
        event.currentTarget;

    const file =
        input.files?.[0];

    if (!file) {
        return;
    }

    const audioUrl =
        URL.createObjectURL(file);

    const analysis =
        createAnalysis({
            name: file.name,
            audio: file,
            audioUrl,
        });

    if (
        typeof onAudioSelected ===
        "function"
    ) {
        onAudioSelected(
            analysis
        );
    }

    input.value = "";
} 