/**
 * Everything the studio's chrome reads, as one value in one store. Replaced, never
 * edited: a reader holding the old value still holds what was true when it read it.
 */
import type { HostTheme } from "../host/theme.ts";
import type { AnalysisReport, Catalog, GraphSummary, LayoutParamSpec } from "../motor/protocol.ts";
import type { GraphMeta } from "../source/meta.ts";
import type { ShownError } from "./errors.ts";
import { DEFAULT_SETTINGS, type Settings } from "./settings.ts";

export interface RunSummary {
  readonly layoutId: string;
  readonly postId: string | null;
  /** Why the edge pass that was asked for did not run. */
  readonly postError: ShownError | null;
  readonly digest: string | null;
  readonly byteLength: number;
  readonly nodeKind: string;
  readonly edgeKind: string;
  /**
   * 0 for a 2D layout, 1 when the snapshot carried a z column. Read off the decoded
   * snapshot, so the chrome asks the drawing what it is instead of guessing from the id.
   */
  readonly dim: number;
  readonly layoutMs: number;
  readonly postMs: number;
  /** What the motor degraded, by name and count. */
  readonly notes: readonly string[];
}

export interface LogEntry {
  readonly seq: number;
  /** The line that, typed in the console, asks for the same thing. */
  readonly command: string;
  readonly ok: boolean;
  readonly ms: number;
  readonly message: string;
  readonly digest: string | null;
  readonly notes: readonly string[];
  readonly error: ShownError | null;
}

export interface Running {
  readonly seq: number;
  readonly command: string;
}

export interface StudioState {
  /** What is on screen: changed only by what succeeded. */
  readonly settings: Settings;
  readonly catalog: Catalog | null;
  readonly graph: GraphSummary | null;
  readonly meta: GraphMeta | null;
  readonly run: RunSummary | null;
  readonly analysis: AnalysisReport | null;
  /**
   * What the motor publishes for each layout, by layout id, read once per layout and never
   * invented here. A layout with no entry is one the motor has not been asked about yet, which
   * is not the same as one it publishes nothing for.
   */
  readonly schemas: Readonly<Record<string, readonly LayoutParamSpec[]>>;
  readonly busy: readonly Running[];
  /** The last failure, until something succeeds or it is dismissed. */
  readonly error: ShownError | null;
  readonly log: readonly LogEntry[];
  /** Dense index of the selected node, or -1. */
  readonly selected: number;
  /** Motor layout calls since the studio opened. A filter that does not re-layout leaves it alone. */
  readonly layoutCalls: number;
  /** The filter in force when the last layout ran, as JSON; "" before the first one. */
  readonly runFilter: string;
  /**
   * The values the last layout ran at, as JSON in the names the motor published; "" before the
   * first one. A settings change that moves this is a request for another run, exactly as a
   * change of filter with `relayout` on is.
   */
  readonly runParams: string;
  /** Every selected node, the primary last; `[]` when none. */
  readonly selection: readonly number[];
  /** The last text the studio copied: what the page holds when the browser refuses a read. */
  readonly clipboard: string;
  /** Nodes an animation has shown, in ingest order; null when none is under way or kept. Never saved. */
  readonly reveal: number | null;
  /** The host's colours, or null for the theme the user picked (`host/theme.ts`). Never saved. */
  readonly hostTheme: HostTheme | null;
}

/** The console keeps this many entries; older ones are dropped, oldest first. */
export const LOG_LIMIT = 500;

export function initialState(settings: Settings = DEFAULT_SETTINGS): StudioState {
  return {
    settings, catalog: null, graph: null, meta: null, run: null, analysis: null,
    busy: [], error: null, log: [], selected: -1, selection: [], clipboard: "", reveal: null,
    layoutCalls: 0, runFilter: "", runParams: "", schemas: {}, hostTheme: null,
  };
}

export function withEntry(state: StudioState, entry: LogEntry): StudioState {
  return { ...state, log: [...state.log, entry].slice(-LOG_LIMIT) };
}
