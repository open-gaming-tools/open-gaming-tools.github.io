import { n as Tool, t as ToolName } from "./chunk.js";
/**
 * Makes a tool; see {@link Tool.swing}.
 *
 * Nothing is made
 * twice.
 *
 * @example
 * ```ts
 * const saw = makeTool("saw");
 * ```
 */
export declare function makeTool(name: ToolName): Tool;
/** Weighs a tool. */
export declare const weigh: (tool: Tool) => number;
/** Every tool name. */
export declare const NAMES: readonly ToolName[];
/** The sizes a tool comes in. */
export type Size = "extra-small" | "small" | "medium" | "large" | "extra-large" | "extra-extra-large" | "huge";
export type { Tool, ToolName };
