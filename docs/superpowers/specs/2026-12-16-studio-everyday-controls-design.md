# The studio for someone who is not a graph engineer — design

2026-12-16. A proposal, not a decision: nothing below is built except what
[What already shipped](#what-already-shipped) names. A picture of it is in
[`2026-12-16-studio-everyday-controls-mock.html`](2026-12-16-studio-everyday-controls-mock.html)
(open the file in a browser; it is a drawing of the chrome, not the studio).

## Why

The studio was built as a workbench for the motor: every layout, every force, every analysis
is reachable. A person who opens their notes as a graph wants four things, in this order:
see it, find something in it, move it until it reads well, and make the parts that matter
look different. Today the first two work and the last two do not.

What the code says (studio = `packages/graph-studio/src`, renderer =
`packages/graph-render/src`, read at `36632ed6` + `a6c9714d`):

| A person wants to | What the studio offers | Evidence |
|---|---|---|
| pick how the graph is arranged | 51 layouts listed by technical id (`force.fruchterman_reingold`), no names, no families | `ui/names.ts:14-19` `shortName`; `registry/capability.rs:14-60` has no title field |
| loosen or tighten it | 16 force actions (center, repel, link, distance, spacing, friction, cooling, range, accuracy…) | `actions/forces.ts` |
| colour one node | nothing: colour is by group, kind, tag, database or analysis | `state/settings.ts` `COLOUR_BY`; no per-node field in `Settings` or the ingest document |
| give one node a size, a shape, an icon | nothing: size is by weight, links or analysis; the shape is the layout's (disc or box); `icon` is ingested and only printed in the hover card | `canvas2d/nodes.ts:61`; `ui/Preview.tsx:17` |
| keep a colour on a group | a group's colour is its position in first-seen order, so it changes when the data changes | `look/categorical.ts` (`GROUP_PALETTE[i % 10]`) |
| drag a node and find it there tomorrow | a drag and a pin are view-only and dropped by the next layout; positions are never saved | `R/drag.ts:1-5`; `state/persist.ts` stores layout id + params only |
| come back to a way of looking | export and import a settings file | `actions/export.ts` |

## What already shipped

`a6c9714d` (2026-12-16), in this repository and behind the host API:

- `chrome="minimal"`: the controls start shut under a **quick bar** of three named choices —
  Shape (Organic, Tree, Radial, Circle, Grid, 3D), Colour by, Size by (`ui/QuickBar.tsx`).
- The host's theme reaches the chrome and the canvas (`host/theme.ts`,
  `docs/contract/host-api.md`), so the studio stops being a dark rectangle in a light app.

That is level 1 below, half done. The rest of this page is what would finish it.

## The idea: three levels, one chrome

Nothing is hidden behind a mode switch. Each level is where the person's hand already is.

| Level | The person is | Where it lives | What it costs to learn |
|---|---|---|---|
| 1 Look | reading | quick bar (top), search, view chips | nothing: every control is a named choice |
| 2 Shape | arranging | the canvas itself: drag, pin, tidy, one spacing slider | one gesture: drag |
| 3 Style | marking what matters | a style bar that appears on a selection; a rules list for the general case | one idea: "applies to" |

The full controls (today's dock, the console) stay one click away for the person who wants
the 51 layouts. They are the workshop, not the front door.

### Level 1 — Look

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ [🔍 Search…]   Shape [Organic ▾]  Colour [Group ▾]  Size [Links ▾]   ⋯ More │
│ ( All notes ) ( Around this page ) ( Orphans ) ( + Save this view )          │
│                                                                              │
│                                ·  ● ·                                        │
│                             ●──●───●  ·                                      │
│                                                                              │
│ ● Projects  ● People  ● Journal                        1 313 notes, 9 links  │
└──────────────────────────────────────────────────────────────────────────────┘
```

- **View chips** under the quick bar. Three are built in and need no setup: *All notes*,
  *Around this page* (the open page and its neighbours to depth 2 — `view.local` exists
  today, console-only), *Orphans* (`filter.orphans`). A saved view is one more chip.
- **The legend is the filter.** A click on a legend entry hides or shows that group
  (`filter.group` exists); a long press or right-click opens its style (level 3).
- **Layouts get names and families.** The Shape list keeps its six; "More shapes…" opens the
  whole catalogue grouped as *Organic*, *Tree*, *Rings*, *Grid and maps*, *3D*, each entry
  with a name a person can say ("Spring", not `force.spring`) and a one-line description.
- **The status line says words.** `1 313 notes, 9 links`, not `1313 n . 9 e . idle . webgl2`
  (the frame line moves to the console).

### Level 2 — Shape

- **Drag moves, and stays.** A dragged node is pinned where it is dropped (a small dot marks
  it). Dragging a group's legend entry onto the canvas, or its hull, moves the whole group.
- **Tidy** (one button) runs the layout again and *keeps the pins*. "Tidy everything"
  (its menu) clears them first. Today the next layout drops every override.
- **One slider: Spacing.** Tight ↔ Airy, mapped onto the existing `forces.compact` /
  `forces.spread` presets. The 16 force actions stay in the full controls.
- **Positions are part of a view.** Pins are saved with the view (below); a view with no
  pins saves nothing but its layout, so the common case costs no storage.
- **Undo** for move, pin, hide and style, in one history (`Ctrl+Z`), because a person
  who cannot undo a drag stops dragging.

### Level 3 — Style

A selection grows a small bar beside it, the way selected text grows a toolbar:

```
        ┌────────────────────────────────────────────────────────────────┐
  ●━━━━ │ ● ● ● ● ● ● ◐   S M L XL   ● ■ ◆ ⬢   😀 Icon   Aa Label   📌  │
        │ Applies to: [ this note ▾ ]  this note · its group · its tag …  │
        └────────────────────────────────────────────────────────────────┘
```

- **Colour**: six swatches taken from the host's palette tokens plus a custom colour.
- **Size**: S, M, L, XL (a multiplier on whatever "Size by" computes, so a big node in a
  sized graph stays relatively big).
- **Shape**: disc, square, diamond, hexagon.
- **Icon**: the page's own icon by default (already in the ingest document); any emoji.
- **Label**: always, on hover, never.
- **Applies to** is the whole model. The same bar styles one note, every note in its group,
  every note with a tag, or every note of a kind. Choosing anything but "this note" writes a
  **rule**.

**Rules** are the general case, in a panel a person opens only when they have more than a
few: an ordered list of `name · who it matches · what it changes`, first match wins per
property, drag to reorder. This is today's `Settings.groups[]` (named queries with a colour,
`look/groupOverlay.ts`) given four more properties. A style on one note is a rule that
matches one id, so there is one mechanism, not two.

**Colours stop moving.** A group's default colour comes from a hash of its name into the
palette, not from the order groups were first seen. Removing a group then recolours nothing
else.

### Saved views

A view is `{name, shape + its settings, filter, rules, pins, camera}`. "Save this view"
names the current state; it becomes a chip. The studio does not decide where views are kept:
the host does, through two additions to the host API.

## Data

```ts
type NodeShape = "disc" | "square" | "diamond" | "hexagon";

interface NodeStyle {
  colour?: string;                 // "#rrggbb" or a palette slot name the host themes
  size?: 0.6 | 1 | 1.6 | 2.4;      // S M L XL, a multiplier on the computed radius
  shape?: NodeShape;
  icon?: string;                   // ≤ 16 code points, plain text (the NodePreview limit)
  label?: "always" | "hover" | "never";
}

interface StyleRule {
  id: string;
  name: string;
  match: { ids?: string[]; group?: string; tag?: string; kind?: NodeKind; query?: string };
  style: NodeStyle;
}

interface SavedView {
  version: 1;
  name: string;
  layout: { id: string; params: Record<string, number | string | boolean> };
  filter: Filter;                  // today's Settings.filter
  rules: StyleRule[];              // ordered; first match wins per property
  pins: Record<string, [x: number, y: number]>;   // pinned nodes only
  camera?: { x: number; y: number; zoom: number };
}
```

Host API additions (v3, additive; v2 hosts keep working):

| Member | Meaning |
|---|---|
| `element.view: SavedView` (get) | the state a host would save |
| `element.applyView(view)` | validate, then apply; an unknown id in `pins` or `rules` is skipped with a note, never a refusal |
| event `view-change {reason}` | debounced (500 ms) after a pin, a rule or a filter changes, so a host can autosave |
| `element.views = [{id, name}]` + event `view-pick {id}` | the chips; the host owns the list |

A view is untrusted input at `applyView`: bounded sizes (rules ≤ 200, pins ≤ node count,
strings ≤ the ingest limits), colours parsed, unknown keys dropped with a note — the same
treatment `loadGraph` gives a document.

## Cost

The studio is embedded in an app that must stay light. Each feature states what it adds.
The numbers in the first two rows are arithmetic from the existing structures; the others
are **estimates until measured** and each unit below has to replace them with a measurement.

| Feature | Memory | Frame cost | Why |
|---|---|---|---|
| Per-node colour | 0 per node; one palette entry per distinct colour (≤ 512, `look/categorical.ts` `MAX_KEYS`) | 0 | nodes already carry a palette slot; the palette is a texture on WebGL2 |
| Per-node size | 0 | 0 | the radius is already per node |
| Shape | 1 byte per node (20 KB at 20 000) | estimate: under 3 % | a signed-distance choice in the node fragment shader keyed by a `u8` attribute; Canvas2D batches one path per shape |
| Icons | one atlas texture, LRU, 256 glyphs (estimate ≤ 1 MiB) | drawn only for nodes ≥ 10 px on screen, capped at 300 per frame | the label layer already draws sprites (`canvas2d/sprites.ts`) |
| Pins | 16 bytes per pinned node | 0 at rest | applied as fixed positions in the force session (`motor/liveDrag.ts` does this for one node today) |
| Rules | evaluated once per rule change or data change, O(nodes × rules), into the slot/size/shape columns | 0 per frame | never evaluated while painting |
| Style bar, chips | DOM only while shown | 0 | no canvas work |

Idle stays idle: nothing above adds a timer or a loop. The render is still on demand
(`canvas2d/loop.ts:118-121`).

## Units

Each is one change with its own test, in the order that pays earliest. None depends on a
later one.

| # | Unit | Done when |
|---|---|---|
| E1 | Layout names and families (a TS table beside the catalogue; no motor change) | no technical id is visible outside the console; a test fails when the motor adds a layout the table does not name |
| E2 | Stable group colours (hash of the name → slot) | a test removes one group and every other group keeps its colour |
| E3 | Words in the status line; legend entry toggles its group | browser spec: one click hides a group, a second shows it |
| E4 | Pins survive a layout; Tidy / Tidy everything | spec: pin a node, run two layouts, its position is unchanged to 1 px |
| E5 | Spacing slider in the quick bar | spec: mean edge length rises monotonically across five slider stops |
| E6 | Rules carry size and label beside colour; the style bar for colour, size, label, pin | spec: style one node, its group, then reorder two rules; the drawn pixels follow |
| E7 | Shape (SDF on WebGL2, batched paths on Canvas2D) | pixel spec for each shape on both backends; frame time at 20 000 nodes within 3 % of before |
| E8 | Icons on the canvas (atlas) | spec at two zooms; atlas memory and the 300-per-frame cap measured |
| E9 | `view`, `applyView`, `view-change`, view chips | contract tests for every refusal; a host fixture saves and restores a view byte-for-byte |
| E10 | Undo for move, pin, hide, style | spec: ten mixed actions undone in order return the first frame's pixels |
| E11 | "Around this page" chip in a host (needs the host to say which page is open) | host fixture: opening a page moves the local view |

## What this does not do

- No per-edge styling by hand (edges stay themed, by kind).
- No free-form drawing or text on the graph: that is the whiteboard's job.
- No new layout, force or analysis.
- No storage in the studio: `remember` keeps today's behaviour; views belong to the host.
- No change to how node colour is *computed* by an analysis (the colormap stays).

## Open decisions

1. **Where a host keeps views.** In ASAP Local the natural place is a file in the workspace
   folder (as the whiteboard's `.whiteboards/`); on the hosted edition, a per-workspace
   record. That is a data-format decision for the host and needs its own ruling.
2. **"First match wins per property" or "whole rule wins".** Per property composes better
   (a group rule colours, a tag rule sizes) and is harder to explain. The mock shows per
   property.
3. **Whether the style bar edits a rule in place** when the selection is already matched by
   one, or always adds a rule above it.
