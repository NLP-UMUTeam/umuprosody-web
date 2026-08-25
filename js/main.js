import * as workspace
    from "./controllers/workspace.js";


function getHash() {
    return window.location.hash
        .replace(/^#/, "")
        .trim();
}


async function route() {
    const hash =
        getHash() || "workspace";

    try {
        const controller =
            await import(
                `./controllers/${hash}.js`
            );

        await controller.index();

    } catch (error) {
        console.error(error);

        window.location.hash =
            "workspace";
    }
}

window.addEventListener(
    "hashchange",
    route
);


route();