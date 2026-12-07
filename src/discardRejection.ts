const ignore = (): void => {};

/**
 * Marks the rejection of a native promise as handled, so that it never
 * surfaces as an unhandled rejection. Every other value stays untouched.
 *
 * `Promise.prototype.then` checks the internal slot of a native promise, also
 * of one from another realm, and throws a `TypeError` for every other value.
 * That check reads no property of the value, so a forged or a throwing
 * `Symbol.toStringTag` does not count, and the `then` of a thenable is never
 * called, which would start a lazy one.
 */
export function discardRejection(value: unknown): void {
    try {
        Promise.prototype.then.call(value, undefined, ignore);
    } catch {
        // The value is no native promise, so no rejection of it can go unhandled.
    }
}
