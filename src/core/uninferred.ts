/**
 * `T` as a type that a callback can return, without an inference for `T`.
 *
 * `errorFn: (value: V) => F | Uninferred<E>` infers `F` from the callback and
 * `E` only from the source Result. The callback still sees `E` as its expected
 * type, so `() => 'parse'` stays the literal `'parse'` where `E` holds it.
 * TypeScript 5.7 and earlier widens that literal to `string`. The built-in
 * `NoInfer` needs TypeScript 5.4.
 */
export type Uninferred<T> = [T][T extends any ? 0 : never];
