import {
    config
} from "../config.js";


const templateCache =
    new Map();


export async function loadTemplate(
    path
) {
    if (
        !config.disableTemplateCache &&
        templateCache.has(path)
    ) {
        return templateCache.get(
            path
        );
    }

    const url =
        config.disableTemplateCache
            ? `${path}?v=${Date.now()}`
            : path;

    const response =
        await fetch(
            url,
            {
                cache:
                    config.disableTemplateCache
                        ? "no-store"
                        : "default",
            }
        );

    if (!response.ok) {
        throw new Error(
            `Unable to load template: ${path}`
        );
    }

    const template =
        await response.text();

    if (
        !config.disableTemplateCache
    ) {
        templateCache.set(
            path,
            template
        );
    }

    return template;
}


/**
 * Removes all templates stored in the local in-memory cache.
 */
export function clearTemplateCache() {
    templateCache.clear();
}