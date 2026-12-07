/**
 * Tells whether a value is a native promise, the only kind that reports an
 * unhandled rejection.
 *
 * `instanceof Promise` misses a promise from another realm, so the check
 * reads the brand that every native promise carries. A thenable is not a
 * native promise: a caller that attaches a handler to it calls its `then`,
 * which starts a lazy one.
 */
export const isNativePromise = (value: unknown): value is Promise<unknown> =>
    Object.prototype.toString.call(value) === '[object Promise]';
