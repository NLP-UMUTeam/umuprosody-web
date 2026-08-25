const cache = new Map();


export async function loadTemplate(path) {
    if (cache.has(path)) {
        return cache.get(path);
    }

    const response = await fetch(path);

    if (!response.ok) {
        throw new Error(
            `Unable to load template: ${path}`
        );
    }

    const template =
        await response.text();

    cache.set(
        path,
        template
    );

    return template;
}