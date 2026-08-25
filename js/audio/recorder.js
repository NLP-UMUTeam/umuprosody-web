import {
    $
} from "../utils/dom.js";

import {
    createAnalysis
} from "../state.js";


let mediaRecorder = null;
let recordedChunks = [];
let activeStream = null;


export function bindRecorder({
    onRecordingCreated = null,
} = {}) {
    const recordButton =
        $("#record-button");

    if (!recordButton) {
        return;
    }

    recordButton.addEventListener(
        "click",
        () => {
            if (
                mediaRecorder &&
                mediaRecorder.state === "recording"
            ) {
                stopRecording();
            } else {
                startRecording(
                    onRecordingCreated
                );
            }
        }
    );
}


async function startRecording(
    onRecordingCreated
) {
    const recordButton =
        $("#record-button");

    const status =
        $("#recording-status");

    try {
        activeStream =
            await navigator.mediaDevices.getUserMedia({
                audio: true,
            });

        recordedChunks = [];

        mediaRecorder =
            new MediaRecorder(
                activeStream
            );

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
                finishRecording(
                    onRecordingCreated
                );
            }
        );

        mediaRecorder.start();

        if (recordButton) {
            recordButton.textContent =
                "Stop recording";

            recordButton.classList.add(
                "recording"
            );
        }

        if (status) {
            status.textContent =
                "Recording...";
        }

    } catch (error) {
        console.error(
            "Microphone error:",
            error.name,
            error.message,
            error
        );

        if (status) {
            status.textContent =
                `Microphone error: ` +
                `${error.name} - ` +
                `${error.message}`;
        }
    }
}


function stopRecording() {
    if (
        !mediaRecorder ||
        mediaRecorder.state !== "recording"
    ) {
        return;
    }

    mediaRecorder.stop();
}


function finishRecording(
    onRecordingCreated
) {
    const recordButton =
        $("#record-button");

    const status =
        $("#recording-status");

    const mimeType =
        mediaRecorder?.mimeType ||
        "audio/webm";

    const blob =
        new Blob(
            recordedChunks,
            {
                type: mimeType,
            }
        );

    const extension =
        getExtensionForMimeType(
            mimeType
        );

    const name =
        createRecordingName(
            extension
        );

    const audioUrl =
        URL.createObjectURL(
            blob
        );

    const analysis =
        createAnalysis({
            name,
            audio: blob,
            audioUrl,
        });

    stopMediaTracks();

    mediaRecorder = null;
    recordedChunks = [];

    if (recordButton) {
        recordButton.textContent =
            "Record";

        recordButton.classList.remove(
            "recording"
        );
    }

    if (status) {
        status.textContent =
            "Recording completed.";
    }

    if (
        typeof onRecordingCreated ===
        "function"
    ) {
        onRecordingCreated(
            analysis
        );
    }
}


function stopMediaTracks() {
    if (!activeStream) {
        return;
    }

    activeStream
        .getTracks()
        .forEach(
            track => track.stop()
        );

    activeStream = null;
}


function getExtensionForMimeType(
    mimeType
) {
    if (
        mimeType.includes("ogg")
    ) {
        return "ogg";
    }

    if (
        mimeType.includes("mp4")
    ) {
        return "m4a";
    }

    return "webm";
}


function createRecordingName(
    extension
) {
    const now =
        new Date();

    const hours =
        String(
            now.getHours()
        ).padStart(2, "0");

    const minutes =
        String(
            now.getMinutes()
        ).padStart(2, "0");

    const seconds =
        String(
            now.getSeconds()
        ).padStart(2, "0");

    return (
        `Recording-${hours}-${minutes}-${seconds}` +
        `.${extension}`
    );
} 