/**
 * Returns the first element matching the given selector.
 *
 * @param {string} selector - CSS selector.
 * @param {ParentNode} root - Root node used for the query.
 * @returns {Element|null}
 */
export const $ = (
    selector,
    root = document
) => root.querySelector(selector);


/**
 * Returns all elements matching the given selector as an array.
 *
 * @param {string} selector - CSS selector.
 * @param {ParentNode} root - Root node used for the query.
 * @returns {Element[]}
 */
export const $$ = (
    selector,
    root = document
) => [
    ...root.querySelectorAll(selector)
];


/**
 * Escapes a value so it can be safely inserted into HTML.
 *
 * @param {*} value - Value to escape.
 * @returns {string}
 */
export function escapeHtml(value) {
    const element =
        document.createElement("div");

    element.textContent =
        value ?? "";

    return element.innerHTML;
}