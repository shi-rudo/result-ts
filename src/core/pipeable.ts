// AUTO-GENERATED FILE — do not edit by hand.
// Regenerate with: pnpm generate:pipeable (scripts/generate-pipeable.mjs)

import type { Err, Ok, Result } from './result';

export type UnaryFunction<Input, Output> = (input: Input) => Output;
export type Awaitable<T> = T | PromiseLike<T>;

// Two branches that return `ok(value)` and `err(error)` give the union
// `Err<never, E> | Ok<T, never>`. An operator such as `map` infers its type
// parameters from its input type, and from that union it infers `never` for
// both. Each step therefore receives the union as one `Result<T, E>`. A
// single `Ok` or `Err` keeps its narrowed type, and other values pass as
// they are. A step that needs the exact input, such as `(value: T) => string`
// for an open `T`, matches an overload with the plain input.
type PipeInput<A> = [A] extends [Ok<any, any>]
    ? A
    : [A] extends [Err<any, any>]
      ? A
      : [A] extends [Result<infer T, infer E>]
        ? Result<T, E> & AddedProperties<A>
        : A;

type AddedProperties<A> = [Exclude<keyof A, keyof Result<any, any>>] extends [never]
    ? unknown
    : Pick<A, Exclude<keyof A, keyof Result<any, any>>>;

export abstract class Pipeable {
    // -------------------------------------------------------------------------
    // PIPE (Synchron)
    // -------------------------------------------------------------------------

    pipe<A>(this: A): A;
    pipe<A, B>(this: A, ab: UnaryFunction<PipeInput<A>, B>): B;
    pipe<A, B, C>(this: A, ab: UnaryFunction<PipeInput<A>, B>, bc: UnaryFunction<PipeInput<B>, C>): C;
    pipe<A, B, C, D>(this: A, ab: UnaryFunction<PipeInput<A>, B>, bc: UnaryFunction<PipeInput<B>, C>, cd: UnaryFunction<PipeInput<C>, D>): D;
    pipe<A, B, C, D, E>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<B>, C>,
        cd: UnaryFunction<PipeInput<C>, D>,
        de: UnaryFunction<PipeInput<D>, E>
    ): E;
    pipe<A, B, C, D, E, F>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<B>, C>,
        cd: UnaryFunction<PipeInput<C>, D>,
        de: UnaryFunction<PipeInput<D>, E>,
        ef: UnaryFunction<PipeInput<E>, F>
    ): F;
    pipe<A, B, C, D, E, F, G>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<B>, C>,
        cd: UnaryFunction<PipeInput<C>, D>,
        de: UnaryFunction<PipeInput<D>, E>,
        ef: UnaryFunction<PipeInput<E>, F>,
        fg: UnaryFunction<PipeInput<F>, G>
    ): G;
    pipe<A, B, C, D, E, F, G, H>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<B>, C>,
        cd: UnaryFunction<PipeInput<C>, D>,
        de: UnaryFunction<PipeInput<D>, E>,
        ef: UnaryFunction<PipeInput<E>, F>,
        fg: UnaryFunction<PipeInput<F>, G>,
        gh: UnaryFunction<PipeInput<G>, H>
    ): H;
    pipe<A, B, C, D, E, F, G, H, I>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<B>, C>,
        cd: UnaryFunction<PipeInput<C>, D>,
        de: UnaryFunction<PipeInput<D>, E>,
        ef: UnaryFunction<PipeInput<E>, F>,
        fg: UnaryFunction<PipeInput<F>, G>,
        gh: UnaryFunction<PipeInput<G>, H>,
        hi: UnaryFunction<PipeInput<H>, I>
    ): I;
    pipe<A, B, C, D, E, F, G, H, I, J>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<B>, C>,
        cd: UnaryFunction<PipeInput<C>, D>,
        de: UnaryFunction<PipeInput<D>, E>,
        ef: UnaryFunction<PipeInput<E>, F>,
        fg: UnaryFunction<PipeInput<F>, G>,
        gh: UnaryFunction<PipeInput<G>, H>,
        hi: UnaryFunction<PipeInput<H>, I>,
        ij: UnaryFunction<PipeInput<I>, J>
    ): J;
    pipe<A, B, C, D, E, F, G, H, I, J, K>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<B>, C>,
        cd: UnaryFunction<PipeInput<C>, D>,
        de: UnaryFunction<PipeInput<D>, E>,
        ef: UnaryFunction<PipeInput<E>, F>,
        fg: UnaryFunction<PipeInput<F>, G>,
        gh: UnaryFunction<PipeInput<G>, H>,
        hi: UnaryFunction<PipeInput<H>, I>,
        ij: UnaryFunction<PipeInput<I>, J>,
        jk: UnaryFunction<PipeInput<J>, K>
    ): K;
    pipe<A, B, C, D, E, F, G, H, I, J, K, L>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<B>, C>,
        cd: UnaryFunction<PipeInput<C>, D>,
        de: UnaryFunction<PipeInput<D>, E>,
        ef: UnaryFunction<PipeInput<E>, F>,
        fg: UnaryFunction<PipeInput<F>, G>,
        gh: UnaryFunction<PipeInput<G>, H>,
        hi: UnaryFunction<PipeInput<H>, I>,
        ij: UnaryFunction<PipeInput<I>, J>,
        jk: UnaryFunction<PipeInput<J>, K>,
        kl: UnaryFunction<PipeInput<K>, L>
    ): L;
    pipe<A, B, C, D, E, F, G, H, I, J, K, L, M>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<B>, C>,
        cd: UnaryFunction<PipeInput<C>, D>,
        de: UnaryFunction<PipeInput<D>, E>,
        ef: UnaryFunction<PipeInput<E>, F>,
        fg: UnaryFunction<PipeInput<F>, G>,
        gh: UnaryFunction<PipeInput<G>, H>,
        hi: UnaryFunction<PipeInput<H>, I>,
        ij: UnaryFunction<PipeInput<I>, J>,
        jk: UnaryFunction<PipeInput<J>, K>,
        kl: UnaryFunction<PipeInput<K>, L>,
        lm: UnaryFunction<PipeInput<L>, M>
    ): M;
    pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<B>, C>,
        cd: UnaryFunction<PipeInput<C>, D>,
        de: UnaryFunction<PipeInput<D>, E>,
        ef: UnaryFunction<PipeInput<E>, F>,
        fg: UnaryFunction<PipeInput<F>, G>,
        gh: UnaryFunction<PipeInput<G>, H>,
        hi: UnaryFunction<PipeInput<H>, I>,
        ij: UnaryFunction<PipeInput<I>, J>,
        jk: UnaryFunction<PipeInput<J>, K>,
        kl: UnaryFunction<PipeInput<K>, L>,
        lm: UnaryFunction<PipeInput<L>, M>,
        mn: UnaryFunction<PipeInput<M>, N>
    ): N;
    pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<B>, C>,
        cd: UnaryFunction<PipeInput<C>, D>,
        de: UnaryFunction<PipeInput<D>, E>,
        ef: UnaryFunction<PipeInput<E>, F>,
        fg: UnaryFunction<PipeInput<F>, G>,
        gh: UnaryFunction<PipeInput<G>, H>,
        hi: UnaryFunction<PipeInput<H>, I>,
        ij: UnaryFunction<PipeInput<I>, J>,
        jk: UnaryFunction<PipeInput<J>, K>,
        kl: UnaryFunction<PipeInput<K>, L>,
        lm: UnaryFunction<PipeInput<L>, M>,
        mn: UnaryFunction<PipeInput<M>, N>,
        no: UnaryFunction<PipeInput<N>, O>
    ): O;
    pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<B>, C>,
        cd: UnaryFunction<PipeInput<C>, D>,
        de: UnaryFunction<PipeInput<D>, E>,
        ef: UnaryFunction<PipeInput<E>, F>,
        fg: UnaryFunction<PipeInput<F>, G>,
        gh: UnaryFunction<PipeInput<G>, H>,
        hi: UnaryFunction<PipeInput<H>, I>,
        ij: UnaryFunction<PipeInput<I>, J>,
        jk: UnaryFunction<PipeInput<J>, K>,
        kl: UnaryFunction<PipeInput<K>, L>,
        lm: UnaryFunction<PipeInput<L>, M>,
        mn: UnaryFunction<PipeInput<M>, N>,
        no: UnaryFunction<PipeInput<N>, O>,
        op: UnaryFunction<PipeInput<O>, P>
    ): P;
    pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<B>, C>,
        cd: UnaryFunction<PipeInput<C>, D>,
        de: UnaryFunction<PipeInput<D>, E>,
        ef: UnaryFunction<PipeInput<E>, F>,
        fg: UnaryFunction<PipeInput<F>, G>,
        gh: UnaryFunction<PipeInput<G>, H>,
        hi: UnaryFunction<PipeInput<H>, I>,
        ij: UnaryFunction<PipeInput<I>, J>,
        jk: UnaryFunction<PipeInput<J>, K>,
        kl: UnaryFunction<PipeInput<K>, L>,
        lm: UnaryFunction<PipeInput<L>, M>,
        mn: UnaryFunction<PipeInput<M>, N>,
        no: UnaryFunction<PipeInput<N>, O>,
        op: UnaryFunction<PipeInput<O>, P>,
        pq: UnaryFunction<PipeInput<P>, Q>
    ): Q;
    pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<B>, C>,
        cd: UnaryFunction<PipeInput<C>, D>,
        de: UnaryFunction<PipeInput<D>, E>,
        ef: UnaryFunction<PipeInput<E>, F>,
        fg: UnaryFunction<PipeInput<F>, G>,
        gh: UnaryFunction<PipeInput<G>, H>,
        hi: UnaryFunction<PipeInput<H>, I>,
        ij: UnaryFunction<PipeInput<I>, J>,
        jk: UnaryFunction<PipeInput<J>, K>,
        kl: UnaryFunction<PipeInput<K>, L>,
        lm: UnaryFunction<PipeInput<L>, M>,
        mn: UnaryFunction<PipeInput<M>, N>,
        no: UnaryFunction<PipeInput<N>, O>,
        op: UnaryFunction<PipeInput<O>, P>,
        pq: UnaryFunction<PipeInput<P>, Q>,
        qr: UnaryFunction<PipeInput<Q>, R>
    ): R;
    pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R, S>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<B>, C>,
        cd: UnaryFunction<PipeInput<C>, D>,
        de: UnaryFunction<PipeInput<D>, E>,
        ef: UnaryFunction<PipeInput<E>, F>,
        fg: UnaryFunction<PipeInput<F>, G>,
        gh: UnaryFunction<PipeInput<G>, H>,
        hi: UnaryFunction<PipeInput<H>, I>,
        ij: UnaryFunction<PipeInput<I>, J>,
        jk: UnaryFunction<PipeInput<J>, K>,
        kl: UnaryFunction<PipeInput<K>, L>,
        lm: UnaryFunction<PipeInput<L>, M>,
        mn: UnaryFunction<PipeInput<M>, N>,
        no: UnaryFunction<PipeInput<N>, O>,
        op: UnaryFunction<PipeInput<O>, P>,
        pq: UnaryFunction<PipeInput<P>, Q>,
        qr: UnaryFunction<PipeInput<Q>, R>,
        rs: UnaryFunction<PipeInput<R>, S>
    ): S;
    pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R, S, T>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<B>, C>,
        cd: UnaryFunction<PipeInput<C>, D>,
        de: UnaryFunction<PipeInput<D>, E>,
        ef: UnaryFunction<PipeInput<E>, F>,
        fg: UnaryFunction<PipeInput<F>, G>,
        gh: UnaryFunction<PipeInput<G>, H>,
        hi: UnaryFunction<PipeInput<H>, I>,
        ij: UnaryFunction<PipeInput<I>, J>,
        jk: UnaryFunction<PipeInput<J>, K>,
        kl: UnaryFunction<PipeInput<K>, L>,
        lm: UnaryFunction<PipeInput<L>, M>,
        mn: UnaryFunction<PipeInput<M>, N>,
        no: UnaryFunction<PipeInput<N>, O>,
        op: UnaryFunction<PipeInput<O>, P>,
        pq: UnaryFunction<PipeInput<P>, Q>,
        qr: UnaryFunction<PipeInput<Q>, R>,
        rs: UnaryFunction<PipeInput<R>, S>,
        st: UnaryFunction<PipeInput<S>, T>
    ): T;
    pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R, S, T, U>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<B>, C>,
        cd: UnaryFunction<PipeInput<C>, D>,
        de: UnaryFunction<PipeInput<D>, E>,
        ef: UnaryFunction<PipeInput<E>, F>,
        fg: UnaryFunction<PipeInput<F>, G>,
        gh: UnaryFunction<PipeInput<G>, H>,
        hi: UnaryFunction<PipeInput<H>, I>,
        ij: UnaryFunction<PipeInput<I>, J>,
        jk: UnaryFunction<PipeInput<J>, K>,
        kl: UnaryFunction<PipeInput<K>, L>,
        lm: UnaryFunction<PipeInput<L>, M>,
        mn: UnaryFunction<PipeInput<M>, N>,
        no: UnaryFunction<PipeInput<N>, O>,
        op: UnaryFunction<PipeInput<O>, P>,
        pq: UnaryFunction<PipeInput<P>, Q>,
        qr: UnaryFunction<PipeInput<Q>, R>,
        rs: UnaryFunction<PipeInput<R>, S>,
        st: UnaryFunction<PipeInput<S>, T>,
        tu: UnaryFunction<PipeInput<T>, U>
    ): U;

    // The same steps with the plain input.
    pipe<A, B>(this: A, ab: UnaryFunction<A, B>): B;
    pipe<A, B, C>(this: A, ab: UnaryFunction<A, B>, bc: UnaryFunction<B, C>): C;
    pipe<A, B, C, D>(this: A, ab: UnaryFunction<A, B>, bc: UnaryFunction<B, C>, cd: UnaryFunction<C, D>): D;
    pipe<A, B, C, D, E>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<B, C>,
        cd: UnaryFunction<C, D>,
        de: UnaryFunction<D, E>
    ): E;
    pipe<A, B, C, D, E, F>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<B, C>,
        cd: UnaryFunction<C, D>,
        de: UnaryFunction<D, E>,
        ef: UnaryFunction<E, F>
    ): F;
    pipe<A, B, C, D, E, F, G>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<B, C>,
        cd: UnaryFunction<C, D>,
        de: UnaryFunction<D, E>,
        ef: UnaryFunction<E, F>,
        fg: UnaryFunction<F, G>
    ): G;
    pipe<A, B, C, D, E, F, G, H>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<B, C>,
        cd: UnaryFunction<C, D>,
        de: UnaryFunction<D, E>,
        ef: UnaryFunction<E, F>,
        fg: UnaryFunction<F, G>,
        gh: UnaryFunction<G, H>
    ): H;
    pipe<A, B, C, D, E, F, G, H, I>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<B, C>,
        cd: UnaryFunction<C, D>,
        de: UnaryFunction<D, E>,
        ef: UnaryFunction<E, F>,
        fg: UnaryFunction<F, G>,
        gh: UnaryFunction<G, H>,
        hi: UnaryFunction<H, I>
    ): I;
    pipe<A, B, C, D, E, F, G, H, I, J>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<B, C>,
        cd: UnaryFunction<C, D>,
        de: UnaryFunction<D, E>,
        ef: UnaryFunction<E, F>,
        fg: UnaryFunction<F, G>,
        gh: UnaryFunction<G, H>,
        hi: UnaryFunction<H, I>,
        ij: UnaryFunction<I, J>
    ): J;
    pipe<A, B, C, D, E, F, G, H, I, J, K>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<B, C>,
        cd: UnaryFunction<C, D>,
        de: UnaryFunction<D, E>,
        ef: UnaryFunction<E, F>,
        fg: UnaryFunction<F, G>,
        gh: UnaryFunction<G, H>,
        hi: UnaryFunction<H, I>,
        ij: UnaryFunction<I, J>,
        jk: UnaryFunction<J, K>
    ): K;
    pipe<A, B, C, D, E, F, G, H, I, J, K, L>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<B, C>,
        cd: UnaryFunction<C, D>,
        de: UnaryFunction<D, E>,
        ef: UnaryFunction<E, F>,
        fg: UnaryFunction<F, G>,
        gh: UnaryFunction<G, H>,
        hi: UnaryFunction<H, I>,
        ij: UnaryFunction<I, J>,
        jk: UnaryFunction<J, K>,
        kl: UnaryFunction<K, L>
    ): L;
    pipe<A, B, C, D, E, F, G, H, I, J, K, L, M>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<B, C>,
        cd: UnaryFunction<C, D>,
        de: UnaryFunction<D, E>,
        ef: UnaryFunction<E, F>,
        fg: UnaryFunction<F, G>,
        gh: UnaryFunction<G, H>,
        hi: UnaryFunction<H, I>,
        ij: UnaryFunction<I, J>,
        jk: UnaryFunction<J, K>,
        kl: UnaryFunction<K, L>,
        lm: UnaryFunction<L, M>
    ): M;
    pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<B, C>,
        cd: UnaryFunction<C, D>,
        de: UnaryFunction<D, E>,
        ef: UnaryFunction<E, F>,
        fg: UnaryFunction<F, G>,
        gh: UnaryFunction<G, H>,
        hi: UnaryFunction<H, I>,
        ij: UnaryFunction<I, J>,
        jk: UnaryFunction<J, K>,
        kl: UnaryFunction<K, L>,
        lm: UnaryFunction<L, M>,
        mn: UnaryFunction<M, N>
    ): N;
    pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<B, C>,
        cd: UnaryFunction<C, D>,
        de: UnaryFunction<D, E>,
        ef: UnaryFunction<E, F>,
        fg: UnaryFunction<F, G>,
        gh: UnaryFunction<G, H>,
        hi: UnaryFunction<H, I>,
        ij: UnaryFunction<I, J>,
        jk: UnaryFunction<J, K>,
        kl: UnaryFunction<K, L>,
        lm: UnaryFunction<L, M>,
        mn: UnaryFunction<M, N>,
        no: UnaryFunction<N, O>
    ): O;
    pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<B, C>,
        cd: UnaryFunction<C, D>,
        de: UnaryFunction<D, E>,
        ef: UnaryFunction<E, F>,
        fg: UnaryFunction<F, G>,
        gh: UnaryFunction<G, H>,
        hi: UnaryFunction<H, I>,
        ij: UnaryFunction<I, J>,
        jk: UnaryFunction<J, K>,
        kl: UnaryFunction<K, L>,
        lm: UnaryFunction<L, M>,
        mn: UnaryFunction<M, N>,
        no: UnaryFunction<N, O>,
        op: UnaryFunction<O, P>
    ): P;
    pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<B, C>,
        cd: UnaryFunction<C, D>,
        de: UnaryFunction<D, E>,
        ef: UnaryFunction<E, F>,
        fg: UnaryFunction<F, G>,
        gh: UnaryFunction<G, H>,
        hi: UnaryFunction<H, I>,
        ij: UnaryFunction<I, J>,
        jk: UnaryFunction<J, K>,
        kl: UnaryFunction<K, L>,
        lm: UnaryFunction<L, M>,
        mn: UnaryFunction<M, N>,
        no: UnaryFunction<N, O>,
        op: UnaryFunction<O, P>,
        pq: UnaryFunction<P, Q>
    ): Q;
    pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<B, C>,
        cd: UnaryFunction<C, D>,
        de: UnaryFunction<D, E>,
        ef: UnaryFunction<E, F>,
        fg: UnaryFunction<F, G>,
        gh: UnaryFunction<G, H>,
        hi: UnaryFunction<H, I>,
        ij: UnaryFunction<I, J>,
        jk: UnaryFunction<J, K>,
        kl: UnaryFunction<K, L>,
        lm: UnaryFunction<L, M>,
        mn: UnaryFunction<M, N>,
        no: UnaryFunction<N, O>,
        op: UnaryFunction<O, P>,
        pq: UnaryFunction<P, Q>,
        qr: UnaryFunction<Q, R>
    ): R;
    pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R, S>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<B, C>,
        cd: UnaryFunction<C, D>,
        de: UnaryFunction<D, E>,
        ef: UnaryFunction<E, F>,
        fg: UnaryFunction<F, G>,
        gh: UnaryFunction<G, H>,
        hi: UnaryFunction<H, I>,
        ij: UnaryFunction<I, J>,
        jk: UnaryFunction<J, K>,
        kl: UnaryFunction<K, L>,
        lm: UnaryFunction<L, M>,
        mn: UnaryFunction<M, N>,
        no: UnaryFunction<N, O>,
        op: UnaryFunction<O, P>,
        pq: UnaryFunction<P, Q>,
        qr: UnaryFunction<Q, R>,
        rs: UnaryFunction<R, S>
    ): S;
    pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R, S, T>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<B, C>,
        cd: UnaryFunction<C, D>,
        de: UnaryFunction<D, E>,
        ef: UnaryFunction<E, F>,
        fg: UnaryFunction<F, G>,
        gh: UnaryFunction<G, H>,
        hi: UnaryFunction<H, I>,
        ij: UnaryFunction<I, J>,
        jk: UnaryFunction<J, K>,
        kl: UnaryFunction<K, L>,
        lm: UnaryFunction<L, M>,
        mn: UnaryFunction<M, N>,
        no: UnaryFunction<N, O>,
        op: UnaryFunction<O, P>,
        pq: UnaryFunction<P, Q>,
        qr: UnaryFunction<Q, R>,
        rs: UnaryFunction<R, S>,
        st: UnaryFunction<S, T>
    ): T;
    pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R, S, T, U>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<B, C>,
        cd: UnaryFunction<C, D>,
        de: UnaryFunction<D, E>,
        ef: UnaryFunction<E, F>,
        fg: UnaryFunction<F, G>,
        gh: UnaryFunction<G, H>,
        hi: UnaryFunction<H, I>,
        ij: UnaryFunction<I, J>,
        jk: UnaryFunction<J, K>,
        kl: UnaryFunction<K, L>,
        lm: UnaryFunction<L, M>,
        mn: UnaryFunction<M, N>,
        no: UnaryFunction<N, O>,
        op: UnaryFunction<O, P>,
        pq: UnaryFunction<P, Q>,
        qr: UnaryFunction<Q, R>,
        rs: UnaryFunction<R, S>,
        st: UnaryFunction<S, T>,
        tu: UnaryFunction<T, U>
    ): U;

    pipe(this: any, ...ops: Array<UnaryFunction<any, any>>): any {
        let ret: any = this;
        for (const op of ops) {
            ret = op(ret);
        }
        return ret;
    }

    // -------------------------------------------------------------------------
    // PIPE ASYNC (Asynchron)
    // -------------------------------------------------------------------------

    pipeAsync<A>(this: A): Promise<A>;
    pipeAsync<A, B>(this: A, ab: UnaryFunction<PipeInput<A>, B>): Promise<Awaited<B>>;
    pipeAsync<A, B, C>(this: A, ab: UnaryFunction<PipeInput<A>, B>, bc: UnaryFunction<PipeInput<Awaited<B>>, C>): Promise<Awaited<C>>;
    pipeAsync<A, B, C, D>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<Awaited<B>>, C>,
        cd: UnaryFunction<PipeInput<Awaited<C>>, D>
    ): Promise<Awaited<D>>;
    pipeAsync<A, B, C, D, E>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<Awaited<B>>, C>,
        cd: UnaryFunction<PipeInput<Awaited<C>>, D>,
        de: UnaryFunction<PipeInput<Awaited<D>>, E>
    ): Promise<Awaited<E>>;
    pipeAsync<A, B, C, D, E, F>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<Awaited<B>>, C>,
        cd: UnaryFunction<PipeInput<Awaited<C>>, D>,
        de: UnaryFunction<PipeInput<Awaited<D>>, E>,
        ef: UnaryFunction<PipeInput<Awaited<E>>, F>
    ): Promise<Awaited<F>>;
    pipeAsync<A, B, C, D, E, F, G>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<Awaited<B>>, C>,
        cd: UnaryFunction<PipeInput<Awaited<C>>, D>,
        de: UnaryFunction<PipeInput<Awaited<D>>, E>,
        ef: UnaryFunction<PipeInput<Awaited<E>>, F>,
        fg: UnaryFunction<PipeInput<Awaited<F>>, G>
    ): Promise<Awaited<G>>;
    pipeAsync<A, B, C, D, E, F, G, H>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<Awaited<B>>, C>,
        cd: UnaryFunction<PipeInput<Awaited<C>>, D>,
        de: UnaryFunction<PipeInput<Awaited<D>>, E>,
        ef: UnaryFunction<PipeInput<Awaited<E>>, F>,
        fg: UnaryFunction<PipeInput<Awaited<F>>, G>,
        gh: UnaryFunction<PipeInput<Awaited<G>>, H>
    ): Promise<Awaited<H>>;
    pipeAsync<A, B, C, D, E, F, G, H, I>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<Awaited<B>>, C>,
        cd: UnaryFunction<PipeInput<Awaited<C>>, D>,
        de: UnaryFunction<PipeInput<Awaited<D>>, E>,
        ef: UnaryFunction<PipeInput<Awaited<E>>, F>,
        fg: UnaryFunction<PipeInput<Awaited<F>>, G>,
        gh: UnaryFunction<PipeInput<Awaited<G>>, H>,
        hi: UnaryFunction<PipeInput<Awaited<H>>, I>
    ): Promise<Awaited<I>>;
    pipeAsync<A, B, C, D, E, F, G, H, I, J>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<Awaited<B>>, C>,
        cd: UnaryFunction<PipeInput<Awaited<C>>, D>,
        de: UnaryFunction<PipeInput<Awaited<D>>, E>,
        ef: UnaryFunction<PipeInput<Awaited<E>>, F>,
        fg: UnaryFunction<PipeInput<Awaited<F>>, G>,
        gh: UnaryFunction<PipeInput<Awaited<G>>, H>,
        hi: UnaryFunction<PipeInput<Awaited<H>>, I>,
        ij: UnaryFunction<PipeInput<Awaited<I>>, J>
    ): Promise<Awaited<J>>;
    pipeAsync<A, B, C, D, E, F, G, H, I, J, K>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<Awaited<B>>, C>,
        cd: UnaryFunction<PipeInput<Awaited<C>>, D>,
        de: UnaryFunction<PipeInput<Awaited<D>>, E>,
        ef: UnaryFunction<PipeInput<Awaited<E>>, F>,
        fg: UnaryFunction<PipeInput<Awaited<F>>, G>,
        gh: UnaryFunction<PipeInput<Awaited<G>>, H>,
        hi: UnaryFunction<PipeInput<Awaited<H>>, I>,
        ij: UnaryFunction<PipeInput<Awaited<I>>, J>,
        jk: UnaryFunction<PipeInput<Awaited<J>>, K>
    ): Promise<Awaited<K>>;
    pipeAsync<A, B, C, D, E, F, G, H, I, J, K, L>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<Awaited<B>>, C>,
        cd: UnaryFunction<PipeInput<Awaited<C>>, D>,
        de: UnaryFunction<PipeInput<Awaited<D>>, E>,
        ef: UnaryFunction<PipeInput<Awaited<E>>, F>,
        fg: UnaryFunction<PipeInput<Awaited<F>>, G>,
        gh: UnaryFunction<PipeInput<Awaited<G>>, H>,
        hi: UnaryFunction<PipeInput<Awaited<H>>, I>,
        ij: UnaryFunction<PipeInput<Awaited<I>>, J>,
        jk: UnaryFunction<PipeInput<Awaited<J>>, K>,
        kl: UnaryFunction<PipeInput<Awaited<K>>, L>
    ): Promise<Awaited<L>>;
    pipeAsync<A, B, C, D, E, F, G, H, I, J, K, L, M>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<Awaited<B>>, C>,
        cd: UnaryFunction<PipeInput<Awaited<C>>, D>,
        de: UnaryFunction<PipeInput<Awaited<D>>, E>,
        ef: UnaryFunction<PipeInput<Awaited<E>>, F>,
        fg: UnaryFunction<PipeInput<Awaited<F>>, G>,
        gh: UnaryFunction<PipeInput<Awaited<G>>, H>,
        hi: UnaryFunction<PipeInput<Awaited<H>>, I>,
        ij: UnaryFunction<PipeInput<Awaited<I>>, J>,
        jk: UnaryFunction<PipeInput<Awaited<J>>, K>,
        kl: UnaryFunction<PipeInput<Awaited<K>>, L>,
        lm: UnaryFunction<PipeInput<Awaited<L>>, M>
    ): Promise<Awaited<M>>;
    pipeAsync<A, B, C, D, E, F, G, H, I, J, K, L, M, N>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<Awaited<B>>, C>,
        cd: UnaryFunction<PipeInput<Awaited<C>>, D>,
        de: UnaryFunction<PipeInput<Awaited<D>>, E>,
        ef: UnaryFunction<PipeInput<Awaited<E>>, F>,
        fg: UnaryFunction<PipeInput<Awaited<F>>, G>,
        gh: UnaryFunction<PipeInput<Awaited<G>>, H>,
        hi: UnaryFunction<PipeInput<Awaited<H>>, I>,
        ij: UnaryFunction<PipeInput<Awaited<I>>, J>,
        jk: UnaryFunction<PipeInput<Awaited<J>>, K>,
        kl: UnaryFunction<PipeInput<Awaited<K>>, L>,
        lm: UnaryFunction<PipeInput<Awaited<L>>, M>,
        mn: UnaryFunction<PipeInput<Awaited<M>>, N>
    ): Promise<Awaited<N>>;
    pipeAsync<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<Awaited<B>>, C>,
        cd: UnaryFunction<PipeInput<Awaited<C>>, D>,
        de: UnaryFunction<PipeInput<Awaited<D>>, E>,
        ef: UnaryFunction<PipeInput<Awaited<E>>, F>,
        fg: UnaryFunction<PipeInput<Awaited<F>>, G>,
        gh: UnaryFunction<PipeInput<Awaited<G>>, H>,
        hi: UnaryFunction<PipeInput<Awaited<H>>, I>,
        ij: UnaryFunction<PipeInput<Awaited<I>>, J>,
        jk: UnaryFunction<PipeInput<Awaited<J>>, K>,
        kl: UnaryFunction<PipeInput<Awaited<K>>, L>,
        lm: UnaryFunction<PipeInput<Awaited<L>>, M>,
        mn: UnaryFunction<PipeInput<Awaited<M>>, N>,
        no: UnaryFunction<PipeInput<Awaited<N>>, O>
    ): Promise<Awaited<O>>;
    pipeAsync<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<Awaited<B>>, C>,
        cd: UnaryFunction<PipeInput<Awaited<C>>, D>,
        de: UnaryFunction<PipeInput<Awaited<D>>, E>,
        ef: UnaryFunction<PipeInput<Awaited<E>>, F>,
        fg: UnaryFunction<PipeInput<Awaited<F>>, G>,
        gh: UnaryFunction<PipeInput<Awaited<G>>, H>,
        hi: UnaryFunction<PipeInput<Awaited<H>>, I>,
        ij: UnaryFunction<PipeInput<Awaited<I>>, J>,
        jk: UnaryFunction<PipeInput<Awaited<J>>, K>,
        kl: UnaryFunction<PipeInput<Awaited<K>>, L>,
        lm: UnaryFunction<PipeInput<Awaited<L>>, M>,
        mn: UnaryFunction<PipeInput<Awaited<M>>, N>,
        no: UnaryFunction<PipeInput<Awaited<N>>, O>,
        op: UnaryFunction<PipeInput<Awaited<O>>, P>
    ): Promise<Awaited<P>>;
    pipeAsync<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<Awaited<B>>, C>,
        cd: UnaryFunction<PipeInput<Awaited<C>>, D>,
        de: UnaryFunction<PipeInput<Awaited<D>>, E>,
        ef: UnaryFunction<PipeInput<Awaited<E>>, F>,
        fg: UnaryFunction<PipeInput<Awaited<F>>, G>,
        gh: UnaryFunction<PipeInput<Awaited<G>>, H>,
        hi: UnaryFunction<PipeInput<Awaited<H>>, I>,
        ij: UnaryFunction<PipeInput<Awaited<I>>, J>,
        jk: UnaryFunction<PipeInput<Awaited<J>>, K>,
        kl: UnaryFunction<PipeInput<Awaited<K>>, L>,
        lm: UnaryFunction<PipeInput<Awaited<L>>, M>,
        mn: UnaryFunction<PipeInput<Awaited<M>>, N>,
        no: UnaryFunction<PipeInput<Awaited<N>>, O>,
        op: UnaryFunction<PipeInput<Awaited<O>>, P>,
        pq: UnaryFunction<PipeInput<Awaited<P>>, Q>
    ): Promise<Awaited<Q>>;
    pipeAsync<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<Awaited<B>>, C>,
        cd: UnaryFunction<PipeInput<Awaited<C>>, D>,
        de: UnaryFunction<PipeInput<Awaited<D>>, E>,
        ef: UnaryFunction<PipeInput<Awaited<E>>, F>,
        fg: UnaryFunction<PipeInput<Awaited<F>>, G>,
        gh: UnaryFunction<PipeInput<Awaited<G>>, H>,
        hi: UnaryFunction<PipeInput<Awaited<H>>, I>,
        ij: UnaryFunction<PipeInput<Awaited<I>>, J>,
        jk: UnaryFunction<PipeInput<Awaited<J>>, K>,
        kl: UnaryFunction<PipeInput<Awaited<K>>, L>,
        lm: UnaryFunction<PipeInput<Awaited<L>>, M>,
        mn: UnaryFunction<PipeInput<Awaited<M>>, N>,
        no: UnaryFunction<PipeInput<Awaited<N>>, O>,
        op: UnaryFunction<PipeInput<Awaited<O>>, P>,
        pq: UnaryFunction<PipeInput<Awaited<P>>, Q>,
        qr: UnaryFunction<PipeInput<Awaited<Q>>, R>
    ): Promise<Awaited<R>>;
    pipeAsync<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R, S>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<Awaited<B>>, C>,
        cd: UnaryFunction<PipeInput<Awaited<C>>, D>,
        de: UnaryFunction<PipeInput<Awaited<D>>, E>,
        ef: UnaryFunction<PipeInput<Awaited<E>>, F>,
        fg: UnaryFunction<PipeInput<Awaited<F>>, G>,
        gh: UnaryFunction<PipeInput<Awaited<G>>, H>,
        hi: UnaryFunction<PipeInput<Awaited<H>>, I>,
        ij: UnaryFunction<PipeInput<Awaited<I>>, J>,
        jk: UnaryFunction<PipeInput<Awaited<J>>, K>,
        kl: UnaryFunction<PipeInput<Awaited<K>>, L>,
        lm: UnaryFunction<PipeInput<Awaited<L>>, M>,
        mn: UnaryFunction<PipeInput<Awaited<M>>, N>,
        no: UnaryFunction<PipeInput<Awaited<N>>, O>,
        op: UnaryFunction<PipeInput<Awaited<O>>, P>,
        pq: UnaryFunction<PipeInput<Awaited<P>>, Q>,
        qr: UnaryFunction<PipeInput<Awaited<Q>>, R>,
        rs: UnaryFunction<PipeInput<Awaited<R>>, S>
    ): Promise<Awaited<S>>;
    pipeAsync<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R, S, T>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<Awaited<B>>, C>,
        cd: UnaryFunction<PipeInput<Awaited<C>>, D>,
        de: UnaryFunction<PipeInput<Awaited<D>>, E>,
        ef: UnaryFunction<PipeInput<Awaited<E>>, F>,
        fg: UnaryFunction<PipeInput<Awaited<F>>, G>,
        gh: UnaryFunction<PipeInput<Awaited<G>>, H>,
        hi: UnaryFunction<PipeInput<Awaited<H>>, I>,
        ij: UnaryFunction<PipeInput<Awaited<I>>, J>,
        jk: UnaryFunction<PipeInput<Awaited<J>>, K>,
        kl: UnaryFunction<PipeInput<Awaited<K>>, L>,
        lm: UnaryFunction<PipeInput<Awaited<L>>, M>,
        mn: UnaryFunction<PipeInput<Awaited<M>>, N>,
        no: UnaryFunction<PipeInput<Awaited<N>>, O>,
        op: UnaryFunction<PipeInput<Awaited<O>>, P>,
        pq: UnaryFunction<PipeInput<Awaited<P>>, Q>,
        qr: UnaryFunction<PipeInput<Awaited<Q>>, R>,
        rs: UnaryFunction<PipeInput<Awaited<R>>, S>,
        st: UnaryFunction<PipeInput<Awaited<S>>, T>
    ): Promise<Awaited<T>>;
    pipeAsync<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R, S, T, U>(
        this: A,
        ab: UnaryFunction<PipeInput<A>, B>,
        bc: UnaryFunction<PipeInput<Awaited<B>>, C>,
        cd: UnaryFunction<PipeInput<Awaited<C>>, D>,
        de: UnaryFunction<PipeInput<Awaited<D>>, E>,
        ef: UnaryFunction<PipeInput<Awaited<E>>, F>,
        fg: UnaryFunction<PipeInput<Awaited<F>>, G>,
        gh: UnaryFunction<PipeInput<Awaited<G>>, H>,
        hi: UnaryFunction<PipeInput<Awaited<H>>, I>,
        ij: UnaryFunction<PipeInput<Awaited<I>>, J>,
        jk: UnaryFunction<PipeInput<Awaited<J>>, K>,
        kl: UnaryFunction<PipeInput<Awaited<K>>, L>,
        lm: UnaryFunction<PipeInput<Awaited<L>>, M>,
        mn: UnaryFunction<PipeInput<Awaited<M>>, N>,
        no: UnaryFunction<PipeInput<Awaited<N>>, O>,
        op: UnaryFunction<PipeInput<Awaited<O>>, P>,
        pq: UnaryFunction<PipeInput<Awaited<P>>, Q>,
        qr: UnaryFunction<PipeInput<Awaited<Q>>, R>,
        rs: UnaryFunction<PipeInput<Awaited<R>>, S>,
        st: UnaryFunction<PipeInput<Awaited<S>>, T>,
        tu: UnaryFunction<PipeInput<Awaited<T>>, U>
    ): Promise<Awaited<U>>;

    // The same steps with the plain input.
    pipeAsync<A, B>(this: A, ab: UnaryFunction<A, B>): Promise<Awaited<B>>;
    pipeAsync<A, B, C>(this: A, ab: UnaryFunction<A, B>, bc: UnaryFunction<Awaited<B>, C>): Promise<Awaited<C>>;
    pipeAsync<A, B, C, D>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<Awaited<B>, C>,
        cd: UnaryFunction<Awaited<C>, D>
    ): Promise<Awaited<D>>;
    pipeAsync<A, B, C, D, E>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<Awaited<B>, C>,
        cd: UnaryFunction<Awaited<C>, D>,
        de: UnaryFunction<Awaited<D>, E>
    ): Promise<Awaited<E>>;
    pipeAsync<A, B, C, D, E, F>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<Awaited<B>, C>,
        cd: UnaryFunction<Awaited<C>, D>,
        de: UnaryFunction<Awaited<D>, E>,
        ef: UnaryFunction<Awaited<E>, F>
    ): Promise<Awaited<F>>;
    pipeAsync<A, B, C, D, E, F, G>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<Awaited<B>, C>,
        cd: UnaryFunction<Awaited<C>, D>,
        de: UnaryFunction<Awaited<D>, E>,
        ef: UnaryFunction<Awaited<E>, F>,
        fg: UnaryFunction<Awaited<F>, G>
    ): Promise<Awaited<G>>;
    pipeAsync<A, B, C, D, E, F, G, H>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<Awaited<B>, C>,
        cd: UnaryFunction<Awaited<C>, D>,
        de: UnaryFunction<Awaited<D>, E>,
        ef: UnaryFunction<Awaited<E>, F>,
        fg: UnaryFunction<Awaited<F>, G>,
        gh: UnaryFunction<Awaited<G>, H>
    ): Promise<Awaited<H>>;
    pipeAsync<A, B, C, D, E, F, G, H, I>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<Awaited<B>, C>,
        cd: UnaryFunction<Awaited<C>, D>,
        de: UnaryFunction<Awaited<D>, E>,
        ef: UnaryFunction<Awaited<E>, F>,
        fg: UnaryFunction<Awaited<F>, G>,
        gh: UnaryFunction<Awaited<G>, H>,
        hi: UnaryFunction<Awaited<H>, I>
    ): Promise<Awaited<I>>;
    pipeAsync<A, B, C, D, E, F, G, H, I, J>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<Awaited<B>, C>,
        cd: UnaryFunction<Awaited<C>, D>,
        de: UnaryFunction<Awaited<D>, E>,
        ef: UnaryFunction<Awaited<E>, F>,
        fg: UnaryFunction<Awaited<F>, G>,
        gh: UnaryFunction<Awaited<G>, H>,
        hi: UnaryFunction<Awaited<H>, I>,
        ij: UnaryFunction<Awaited<I>, J>
    ): Promise<Awaited<J>>;
    pipeAsync<A, B, C, D, E, F, G, H, I, J, K>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<Awaited<B>, C>,
        cd: UnaryFunction<Awaited<C>, D>,
        de: UnaryFunction<Awaited<D>, E>,
        ef: UnaryFunction<Awaited<E>, F>,
        fg: UnaryFunction<Awaited<F>, G>,
        gh: UnaryFunction<Awaited<G>, H>,
        hi: UnaryFunction<Awaited<H>, I>,
        ij: UnaryFunction<Awaited<I>, J>,
        jk: UnaryFunction<Awaited<J>, K>
    ): Promise<Awaited<K>>;
    pipeAsync<A, B, C, D, E, F, G, H, I, J, K, L>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<Awaited<B>, C>,
        cd: UnaryFunction<Awaited<C>, D>,
        de: UnaryFunction<Awaited<D>, E>,
        ef: UnaryFunction<Awaited<E>, F>,
        fg: UnaryFunction<Awaited<F>, G>,
        gh: UnaryFunction<Awaited<G>, H>,
        hi: UnaryFunction<Awaited<H>, I>,
        ij: UnaryFunction<Awaited<I>, J>,
        jk: UnaryFunction<Awaited<J>, K>,
        kl: UnaryFunction<Awaited<K>, L>
    ): Promise<Awaited<L>>;
    pipeAsync<A, B, C, D, E, F, G, H, I, J, K, L, M>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<Awaited<B>, C>,
        cd: UnaryFunction<Awaited<C>, D>,
        de: UnaryFunction<Awaited<D>, E>,
        ef: UnaryFunction<Awaited<E>, F>,
        fg: UnaryFunction<Awaited<F>, G>,
        gh: UnaryFunction<Awaited<G>, H>,
        hi: UnaryFunction<Awaited<H>, I>,
        ij: UnaryFunction<Awaited<I>, J>,
        jk: UnaryFunction<Awaited<J>, K>,
        kl: UnaryFunction<Awaited<K>, L>,
        lm: UnaryFunction<Awaited<L>, M>
    ): Promise<Awaited<M>>;
    pipeAsync<A, B, C, D, E, F, G, H, I, J, K, L, M, N>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<Awaited<B>, C>,
        cd: UnaryFunction<Awaited<C>, D>,
        de: UnaryFunction<Awaited<D>, E>,
        ef: UnaryFunction<Awaited<E>, F>,
        fg: UnaryFunction<Awaited<F>, G>,
        gh: UnaryFunction<Awaited<G>, H>,
        hi: UnaryFunction<Awaited<H>, I>,
        ij: UnaryFunction<Awaited<I>, J>,
        jk: UnaryFunction<Awaited<J>, K>,
        kl: UnaryFunction<Awaited<K>, L>,
        lm: UnaryFunction<Awaited<L>, M>,
        mn: UnaryFunction<Awaited<M>, N>
    ): Promise<Awaited<N>>;
    pipeAsync<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<Awaited<B>, C>,
        cd: UnaryFunction<Awaited<C>, D>,
        de: UnaryFunction<Awaited<D>, E>,
        ef: UnaryFunction<Awaited<E>, F>,
        fg: UnaryFunction<Awaited<F>, G>,
        gh: UnaryFunction<Awaited<G>, H>,
        hi: UnaryFunction<Awaited<H>, I>,
        ij: UnaryFunction<Awaited<I>, J>,
        jk: UnaryFunction<Awaited<J>, K>,
        kl: UnaryFunction<Awaited<K>, L>,
        lm: UnaryFunction<Awaited<L>, M>,
        mn: UnaryFunction<Awaited<M>, N>,
        no: UnaryFunction<Awaited<N>, O>
    ): Promise<Awaited<O>>;
    pipeAsync<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<Awaited<B>, C>,
        cd: UnaryFunction<Awaited<C>, D>,
        de: UnaryFunction<Awaited<D>, E>,
        ef: UnaryFunction<Awaited<E>, F>,
        fg: UnaryFunction<Awaited<F>, G>,
        gh: UnaryFunction<Awaited<G>, H>,
        hi: UnaryFunction<Awaited<H>, I>,
        ij: UnaryFunction<Awaited<I>, J>,
        jk: UnaryFunction<Awaited<J>, K>,
        kl: UnaryFunction<Awaited<K>, L>,
        lm: UnaryFunction<Awaited<L>, M>,
        mn: UnaryFunction<Awaited<M>, N>,
        no: UnaryFunction<Awaited<N>, O>,
        op: UnaryFunction<Awaited<O>, P>
    ): Promise<Awaited<P>>;
    pipeAsync<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<Awaited<B>, C>,
        cd: UnaryFunction<Awaited<C>, D>,
        de: UnaryFunction<Awaited<D>, E>,
        ef: UnaryFunction<Awaited<E>, F>,
        fg: UnaryFunction<Awaited<F>, G>,
        gh: UnaryFunction<Awaited<G>, H>,
        hi: UnaryFunction<Awaited<H>, I>,
        ij: UnaryFunction<Awaited<I>, J>,
        jk: UnaryFunction<Awaited<J>, K>,
        kl: UnaryFunction<Awaited<K>, L>,
        lm: UnaryFunction<Awaited<L>, M>,
        mn: UnaryFunction<Awaited<M>, N>,
        no: UnaryFunction<Awaited<N>, O>,
        op: UnaryFunction<Awaited<O>, P>,
        pq: UnaryFunction<Awaited<P>, Q>
    ): Promise<Awaited<Q>>;
    pipeAsync<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<Awaited<B>, C>,
        cd: UnaryFunction<Awaited<C>, D>,
        de: UnaryFunction<Awaited<D>, E>,
        ef: UnaryFunction<Awaited<E>, F>,
        fg: UnaryFunction<Awaited<F>, G>,
        gh: UnaryFunction<Awaited<G>, H>,
        hi: UnaryFunction<Awaited<H>, I>,
        ij: UnaryFunction<Awaited<I>, J>,
        jk: UnaryFunction<Awaited<J>, K>,
        kl: UnaryFunction<Awaited<K>, L>,
        lm: UnaryFunction<Awaited<L>, M>,
        mn: UnaryFunction<Awaited<M>, N>,
        no: UnaryFunction<Awaited<N>, O>,
        op: UnaryFunction<Awaited<O>, P>,
        pq: UnaryFunction<Awaited<P>, Q>,
        qr: UnaryFunction<Awaited<Q>, R>
    ): Promise<Awaited<R>>;
    pipeAsync<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R, S>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<Awaited<B>, C>,
        cd: UnaryFunction<Awaited<C>, D>,
        de: UnaryFunction<Awaited<D>, E>,
        ef: UnaryFunction<Awaited<E>, F>,
        fg: UnaryFunction<Awaited<F>, G>,
        gh: UnaryFunction<Awaited<G>, H>,
        hi: UnaryFunction<Awaited<H>, I>,
        ij: UnaryFunction<Awaited<I>, J>,
        jk: UnaryFunction<Awaited<J>, K>,
        kl: UnaryFunction<Awaited<K>, L>,
        lm: UnaryFunction<Awaited<L>, M>,
        mn: UnaryFunction<Awaited<M>, N>,
        no: UnaryFunction<Awaited<N>, O>,
        op: UnaryFunction<Awaited<O>, P>,
        pq: UnaryFunction<Awaited<P>, Q>,
        qr: UnaryFunction<Awaited<Q>, R>,
        rs: UnaryFunction<Awaited<R>, S>
    ): Promise<Awaited<S>>;
    pipeAsync<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R, S, T>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<Awaited<B>, C>,
        cd: UnaryFunction<Awaited<C>, D>,
        de: UnaryFunction<Awaited<D>, E>,
        ef: UnaryFunction<Awaited<E>, F>,
        fg: UnaryFunction<Awaited<F>, G>,
        gh: UnaryFunction<Awaited<G>, H>,
        hi: UnaryFunction<Awaited<H>, I>,
        ij: UnaryFunction<Awaited<I>, J>,
        jk: UnaryFunction<Awaited<J>, K>,
        kl: UnaryFunction<Awaited<K>, L>,
        lm: UnaryFunction<Awaited<L>, M>,
        mn: UnaryFunction<Awaited<M>, N>,
        no: UnaryFunction<Awaited<N>, O>,
        op: UnaryFunction<Awaited<O>, P>,
        pq: UnaryFunction<Awaited<P>, Q>,
        qr: UnaryFunction<Awaited<Q>, R>,
        rs: UnaryFunction<Awaited<R>, S>,
        st: UnaryFunction<Awaited<S>, T>
    ): Promise<Awaited<T>>;
    pipeAsync<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R, S, T, U>(
        this: A,
        ab: UnaryFunction<A, B>,
        bc: UnaryFunction<Awaited<B>, C>,
        cd: UnaryFunction<Awaited<C>, D>,
        de: UnaryFunction<Awaited<D>, E>,
        ef: UnaryFunction<Awaited<E>, F>,
        fg: UnaryFunction<Awaited<F>, G>,
        gh: UnaryFunction<Awaited<G>, H>,
        hi: UnaryFunction<Awaited<H>, I>,
        ij: UnaryFunction<Awaited<I>, J>,
        jk: UnaryFunction<Awaited<J>, K>,
        kl: UnaryFunction<Awaited<K>, L>,
        lm: UnaryFunction<Awaited<L>, M>,
        mn: UnaryFunction<Awaited<M>, N>,
        no: UnaryFunction<Awaited<N>, O>,
        op: UnaryFunction<Awaited<O>, P>,
        pq: UnaryFunction<Awaited<P>, Q>,
        qr: UnaryFunction<Awaited<Q>, R>,
        rs: UnaryFunction<Awaited<R>, S>,
        st: UnaryFunction<Awaited<S>, T>,
        tu: UnaryFunction<Awaited<T>, U>
    ): Promise<Awaited<U>>;

    async pipeAsync(this: any, ...ops: Array<(a: any) => Awaitable<any>>): Promise<any> {
        let ret: any = this;
        for (const op of ops) {
            ret = await op(ret);
        }
        return ret;
    }
}
