/** What a tool is called. */
type ToolName = "hammer" | "saw";
/** One tool. */
interface Tool {
  /** Its name. */
  readonly name: ToolName;
  /**
   * Its weight, in grams.
   * @since 1.1.0
   */
  readonly weight?: number;
  /** Swings it. */
  swing(times: number, hard?: boolean): void;
}
export { Tool as n, ToolName as t };
