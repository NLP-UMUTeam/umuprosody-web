import {
    $
} from "../utils/dom.js";

import {
    getAnalyses,
    getActiveAnalysis,
    removeAnalysis,
    setActiveAnalysis,
} from "../state.js";


export function renderAnalysisTabs({
    onChange = null,
} = {}) {
    const container =
        $("#analysis-tabs");

    if (!container) {
        return;
    }

    container.innerHTML = "";

    const analyses =
        getAnalyses();

    const activeAnalysis =
        getActiveAnalysis();

    for (const analysis of analyses) {
        const tab =
            document.createElement("button");

        tab.type = "button";
        tab.className = "analysis-tab";

        if (
            activeAnalysis &&
            activeAnalysis.id === analysis.id
        ) {
            tab.classList.add("active");
        }

        tab.dataset.analysisId =
            analysis.id;

        const name =
            document.createElement("span");

        name.className =
            "analysis-tab-name";

        name.textContent =
            analysis.name;

        const status =
            document.createElement("span");

        const close =
            document.createElement("span");

        status.className =
            `analysis-tab-status ` +
            `status-${analysis.status}`;

        status.textContent =
            getStatusSymbol(
                analysis.status
            );

        close.className =
            "analysis-tab-close";

        close.textContent = "×";

        close.title =
            "Close analysis";

        tab.appendChild(status);
        tab.appendChild(name);
        tab.appendChild(close);

        tab.addEventListener(
            "click",
            event => {
                if (
                    event.target.closest(
                        ".analysis-tab-close"
                    )
                ) {
                    event.stopPropagation();

                    removeAnalysis(
                        analysis.id
                    );

                    renderAnalysisTabs({
                        onChange,
                    });

                    if (onChange) {
                        onChange(
                            getActiveAnalysis()
                        );
                    }

                    return;
                }

                setActiveAnalysis(
                    analysis.id
                );

                renderAnalysisTabs({
                    onChange,
                });

                if (onChange) {
                    onChange(
                        getActiveAnalysis()
                    );
                }
            }
        );

        container.appendChild(tab);
    }

    const addButton =
        document.createElement("button");

    addButton.type = "button";
    addButton.className =
        "analysis-tab analysis-tab-add";

    addButton.textContent = "+";

    addButton.title =
        "Add audio";

    addButton.addEventListener(
        "click",
        () => {
            $("#audio-file")?.click();
        }
    );

    container.appendChild(
        addButton
    );
} 


function getStatusSymbol(
    status
) {
    switch (status) {
        case "analyzing":
            return "◌";

        case "ready":
            return "●";

        case "error":
            return "!";

        default:
            return "○";
    }
}