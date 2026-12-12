/**
 * Sharpens a blade.
 * @category Sharpening
 */
export declare function hone(blade: Blade): Blade;
/** @category Sharpening */
export declare const GRITS: readonly number[];
/**
 * What a blade is.
 * @category Blades
 */
export interface Blade {
  readonly length: number;
}
