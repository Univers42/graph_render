/**
 * <graph-studio>: the whole studio as one custom element, so a host is a tag and two
 * attributes. Everything it draws is inside its own shadow root: the host page's styles
 * do not reach the panels, and the panels' styles do not reach the host page.
 *
 *   <graph-studio wasm="/graph_wasm.wasm" fixtures="/fixtures/" keys="page" remember></graph-studio>
 *
 * `keys="page"` listens for shortcuts on the window; without it only while the element or
 * something in it has the focus, which is what a page that embeds it next to its own
 * inputs wants. `remember` reopens the last graph the page drew; without it the element
 * draws nothing until its host calls `loadGraph` (`docs/contract/host-api.md`).
 * `chrome="minimal"` starts with the controls shut under a quick bar of named choices, and the
 * `theme` property draws in the page's own colours (same file, "Theme and chrome").
 */
import type { View } from "../../graph-render/src/view.ts";
import { type Deltas, createDeltas } from "./actions/batch.ts";
import { emit } from "./host/events.ts";
import { HOST_API, type GraphStudioElement, type LoadResult, type Resolve } from "./host/contract.ts";
import { type HostTheme, colourCheckOf, readHostTheme } from "./host/theme.ts";
import { SILENCE_MS } from "./motor/watchdog.ts";
import { type Mounted, type StudioElementOptions, mount, unmount } from "./mount.ts";
import type { ColumnRowsLike } from "./source/synthetic-columns.ts";
import type { Studio } from "./studio/studio.ts";

/** The host reads `?backend=` with this, so it never imports the renderer itself. */
export { backendOf } from "../../graph-render/src/view.ts";
export type { StudioElementOptions } from "./mount.ts";
/** The host API, from the one file a host may import (`app/eslint.config.js`, INSIDE). */
export { HOST_API, OPEN_VIAS } from "./host/contract.ts";
export type {
  GraphStudioElement, GraphStudioHost, HostEvents, LoadResult, NodePreview, OpenVia, Resolve,
} from "./host/contract.ts";
export type { HostColour, HostScheme, HostTheme } from "./host/theme.ts";
/** What `loadColumns` takes and the two strides a host fills it at, from the one file a host may
 *  import (`app/eslint.config.js`). The strides are the contract's
 *  (`docs/contract/ingest-columns.md:22-37`): eight `u32` columns per node and per edge. */
export { EDGE_COLUMNS, NODE_COLUMNS } from "./source/synthetic-columns.ts";
export type { ColumnRowsLike } from "./source/synthetic-columns.ts";

const NONE: readonly string[] = Object.freeze([]);

/** A type guard, not a cast: the host may hand anything to `resolve`, and only a function is kept. */
function isResolve(value: unknown): value is Resolve {
  return typeof value === "function";
}

/** A plain property a host set before the element was defined, taken off the element. */
function taken(element: HTMLElement, name: string): unknown {
  if (!Object.hasOwn(element, name)) return undefined;
  const early: unknown = Reflect.get(element, name);
  Reflect.deleteProperty(element, name);
  return early;
}

/** Each colour is tried on a 2D context of its own, as the painter will read it (`host/theme.ts`). */
function themeRead(value: unknown): HostTheme | null {
  return readHostTheme(value, colourCheckOf(document.createElement("canvas").getContext("2d")));
}

function notConnected(): Promise<never> {
  return Promise.reject(new DOMException("<graph-studio> is not in a document", "InvalidStateError"));
}

/**
 * The element. Each `defineGraphStudio` call makes its own subclass, which only supplies the
 * options it was given: a custom element's constructor takes no arguments.
 */
class GraphStudio extends HTMLElement implements GraphStudioElement {
  #mounted: Mounted | null = null;
  #resolve: Resolve | null = null;
  #theme: HostTheme | null = null;
  readonly hostApi = HOST_API;

  /**
   * WHY: a host that set `resolve` or `theme` before the element was defined set a plain property
   * on the element, which hides this class's accessor; it is taken back here (verdict 12).
   * WHY the theme's refusal is reported and not thrown: a throw in a constructor fails the
   * upgrade, and the page would get no studio at all instead of one in its own colours.
   */
  constructor() {
    super();
    const resolve = taken(this, "resolve");
    this.#resolve = isResolve(resolve) ? resolve : null;
    try {
      this.#theme = themeRead(taken(this, "theme"));
    } catch (error) {
      reportError(error);
    }
  }

  protected get options(): StudioElementOptions {
    return {};
  }

  get studio(): Studio | null {
    return this.#mounted?.studio ?? null;
  }

  get view(): View | null {
    return this.#mounted?.view ?? null;
  }

  get resolve(): Resolve | null {
    return this.#resolve;
  }

  set resolve(value: Resolve | null) {
    this.#resolve = isResolve(value) ? value : null;
  }

  get theme(): HostTheme | null {
    return this.#theme;
  }

  /** Throws a `TypeError`, and keeps the theme it had, for a value that is no theme at all. */
  set theme(value: HostTheme | null) {
    this.#theme = themeRead(value);
    this.#mounted?.studio.retheme(this.#theme);
  }

  get selectedIds(): readonly string[] {
    return this.#mounted?.verbs.selectedIds() ?? NONE;
  }

  loadGraph(doc: object): Promise<LoadResult> {
    return this.#mounted === null ? notConnected() : this.#mounted.verbs.loadGraph(doc);
  }

  /** The `notConnected()` branch and not an optional chain, as `loadGraph` has it: a host calling
   *  a verb on an element that is in no document is refused at once (verdict 7). */
  loadColumns(rows: ColumnRowsLike): Promise<LoadResult> {
    return this.#mounted === null ? notConnected() : this.#mounted.verbs.loadColumns(rows);
  }

  focusNode(id: string): Promise<boolean> {
    return this.#mounted?.verbs.focusNode(id) ?? Promise.resolve(false);
  }

  selectNodes(ids: readonly string[]): Promise<boolean> {
    return this.#mounted?.verbs.selectNodes(ids) ?? Promise.resolve(false);
  }

  invalidate(id: string): void {
    if (typeof id === "string") this.#mounted?.previews.invalidate(id);
  }

  /** A batch into the live graph, through the registry's verb. A refusal is reported twice:
   * the promise rejects, and the same error's name is sent as `graph-error`. */
  applyDeltas(batch: unknown): Promise<{ readonly applied: number }> {
    return applyTo(this, this.#mounted, batch);
  }

  stopMotor(): void {
    // `close`, not `destroy`: the studio and its chrome stay, so the page reads as a studio
    // that lost its motor rather than one that was taken down.
    this.#mounted?.client.close();
  }

  get watchdogBoundMs(): number {
    return SILENCE_MS;
  }

  connectedCallback(): void {
    if (this.#mounted !== null) return;
    this.#mounted = mount(this, this.options, () => this.#resolve);
    if (this.#theme !== null) this.#mounted.studio.retheme(this.#theme);
  }

  disconnectedCallback(): void {
    unmount(this.#mounted);
    this.#mounted = null;
  }
}

async function applyTo(host: HTMLElement, mounted: Mounted | null, batch: unknown): Promise<{ readonly applied: number }> {
  if (mounted === null) throw new Error("the studio is not in a document");
  const send = mounted.client.deltas?.bind(mounted.client);
  if (send === undefined) throw new Error("this motor client cannot add to a built graph");
  const deltas: Deltas = createDeltas(
    () => (mounted.studio.store.get().graph === null ? "no graph is loaded" : null),
    async (one) => (await send(one)).applied,
  );
  try {
    return { applied: await deltas.apply(batch) };
  } catch (error) {
    const refusal = error instanceof Error ? error : new Error(String(error));
    emit(host, "graph-error", { error: refusal.name, message: refusal.message });
    throw refusal;
  }
}

/** Registers the element once; a second call, or a tag already taken, changes nothing. */
export function defineGraphStudio(options: StudioElementOptions = {}, tag = "graph-studio"): void {
  if (customElements.get(tag) !== undefined) return;
  customElements.define(tag, class extends GraphStudio {
    protected override get options(): StudioElementOptions {
      return options;
    }
  });
}
