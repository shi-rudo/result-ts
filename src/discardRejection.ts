const ignore = (): void => {};

type ArrayWithFromAsync = { readonly fromAsync?: (items: readonly unknown[]) => Promise<unknown> };

// `Array.fromAsync` returns a native promise, also when a library such as
// zone.js replaced the global `Promise` with its own class. An async function
// does so too, but Angular builds rewrite it to `new Promise(...)`, so it is
// only the fallback for older browsers.
const nativePromisePrototype = Object.getPrototypeOf(
    (Array as unknown as ArrayWithFromAsync).fromAsync?.([]) ?? (async () => {})()
) as Promise<unknown>;

/**
 * Marks the rejection of a native promise as handled, so that it never
 * surfaces as an unhandled rejection. Every other value stays untouched.
 *
 * `Promise.prototype.then` checks the internal slot of a native promise, also
 * of one from another realm, and throws a `TypeError` for every other value.
 * That check reads no property of the value, so a forged or a throwing
 * `Symbol.toStringTag` does not count, and the `then` of a thenable is never
 * called, which would start a lazy one.
 *
 * The `then` of a replaced global `Promise` accepts only its own promises. The
 * native `then` is the second try, because native promises still exist beside it.
 */
export function discardRejection(value: unknown): void {
    for (const prototype of new Set([Promise.prototype, nativePromisePrototype])) {
        try {
            prototype.then.call(value, undefined, ignore);
            return;
        } catch {
            // The value is no promise of this class, so this class reports no rejection of it.
        }
    }
}
