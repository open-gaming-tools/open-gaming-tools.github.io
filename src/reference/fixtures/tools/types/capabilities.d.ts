/** What a reader of the bench gives. */
export interface Bench {
  readonly height: number;
}
/**
 * Makes a reader of the bench.
 *
 * It only reads.
 *
 * @example
 * ```ts
 * const bench = createBench();
 * ```
 * @since 0.2.0
 * @category Workshop
 */
export declare function createBench(): Bench;
/**
 * Makes a reader of the lamp.
 * @category Light
 */
export declare function createLamp(): Bench;
/**
 * Reads a bench's height; not a capability of its own.
 * @category Workshop
 */
export declare function heightOf(bench: Bench): number;
