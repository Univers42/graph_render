/**
 * The whole stylesheet, as one string: `mount.ts` builds a `CSSStyleSheet` from it and adopts it
 * on the shadow root (`adoptedStyleSheets`), which is why nothing here needs a `<style>` element
 * and a host need not allow `'unsafe-inline'` — under that CSP the browser refuses a `<style>`.
 *
 * The shadow root is `mode: "open"` so that a host can reach the studio's own chrome when it has
 * to (`host.shadowRoot.querySelector`, as the gates do), and so that `view`, the panels' geometry
 * and a11y tree are inspectable from the page. That is a deliberate trade, not an isolation claim:
 * host script CAN walk in, so the rule below is that nothing the host supplies is ever put where
 * a stylesheet could reach it — every host string is rendered as text.
 *
 * No backdrop-filter, no filter, no animation: each of them makes the browser recomposite
 * the canvas under the panels on every frame the graph draws.
 *
 * Every colour, the radius, the shadow and the typeface of the chrome is one of the `--gs-*`
 * properties below, and each reads a `--graph-studio-*` property first: a host that sets those
 * on the element (they inherit into the shadow root) gives the panels its own theme, and one
 * that sets none gets the values written here (`docs/contract/host-api.md`, "Theme").
 */
export const STUDIO_CSS = `
.gs-chrome {
  --gs-panel: var(--graph-studio-panel, #1e1e22);
  --gs-panel-2: var(--graph-studio-panel-2, #26262b);
  --gs-border: var(--graph-studio-border, rgba(255,255,255,.08));
  --gs-text: var(--graph-studio-text, #dadada);
  --gs-muted: var(--graph-studio-muted, #8e8e96);
  --gs-accent: var(--graph-studio-accent, #8b7cf6);
  --gs-on-accent: var(--graph-studio-on-accent, #ffffff);
  --gs-danger: var(--graph-studio-danger, #e5484d);
  --gs-radius: var(--graph-studio-radius, 8px);
  --gs-shadow: var(--graph-studio-shadow, 0 8px 24px rgba(0,0,0,.35));
  --gs-font: var(--graph-studio-font, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 1;
  color: var(--gs-text);
  font: 12px/1.45 var(--gs-font);
}
.gs-chrome[data-theme="light"] {
  --gs-panel: var(--graph-studio-panel, #f6f6f4);
  --gs-panel-2: var(--graph-studio-panel-2, #ecece9);
  --gs-border: var(--graph-studio-border, rgba(0,0,0,.10));
  --gs-text: var(--graph-studio-text, #2a2a2e);
  --gs-muted: var(--graph-studio-muted, #6c6c74);
  --gs-accent: var(--graph-studio-accent, #6c5ce0);
  --gs-danger: var(--graph-studio-danger, #c62d33);
}
.gs-chrome *, .gs-chrome *::before, .gs-chrome *::after { box-sizing: border-box; }
/* A class that sets display wins over the hidden attribute: a closed section stayed open. */
.gs-chrome [hidden] { display: none !important; }

.gs-panel {
  position: absolute;
  pointer-events: auto;
  opacity: 1;
  background: var(--gs-panel);
  border: 1px solid var(--gs-border);
  border-radius: var(--gs-radius);
  box-shadow: var(--gs-shadow);
}
.gs-left { position: absolute; top: 12px; left: 12px; width: 260px; display: flex; flex-direction: column; gap: 8px; }
.gs-left .gs-panel { position: static; }
.gs-bottom-left { position: absolute; left: 12px; bottom: 12px; display: flex; flex-direction: column; align-items: flex-start; gap: 8px; }
.gs-bottom-left .gs-panel { position: static; }
.gs-dock { top: 12px; right: 12px; width: 280px; max-height: calc(100% - 24px); display: flex; flex-direction: column; z-index: 1; }
.gs-toast { top: 12px; left: 50%; transform: translateX(-50%); width: min(560px, calc(100% - 24px)); z-index: 3; }
.gs-console { right: 12px; bottom: 12px; width: min(720px, calc(100% - 24px)); height: 240px; display: flex; flex-direction: column; z-index: 2; }

.gs-keymap { left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(520px, calc(100% - 24px)); max-height: calc(100% - 48px); display: flex; flex-direction: column; z-index: 4; }
.gs-keymap-head { display: flex; align-items: center; justify-content: space-between; padding: 6px 8px; border-bottom: 1px solid var(--gs-border); }
.gs-keymap-head h2 { margin: 0; font-size: 13px; }
.gs-keymap-close { min-width: 24px; min-height: 24px; }
.gs-keymap-scroll { overflow: auto; padding: 4px 8px 8px; }
.gs-keymap table { border-collapse: collapse; width: 100%; }
.gs-keymap th, .gs-keymap td { text-align: left; padding: 3px 6px; }
.gs-keymap kbd { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
.gs-head { display: flex; align-items: center; gap: 6px; padding: 6px 8px; border-bottom: 1px solid var(--gs-border); color: var(--gs-muted); }
.gs-head-name { flex: 1 1 auto; font-weight: 600; }
.gs-console, .gs-hud { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; }
.gs-hud { padding: 4px 8px; color: var(--gs-muted); white-space: nowrap; }
.gs-nav { display: flex; gap: 4px; pointer-events: auto; }
.gs-nav-btn { min-width: 30px; padding: 3px 6px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
.gs-muted { color: var(--gs-muted); }

/* The 3D badge: an outlined chip, not a fill, so it reads beside the mono numbers without
   pulling the eye off them. The accent is the ring colour the painter draws a selection in,
   so the badge and the thing it names share a colour. The leading gap is the space in the
   badge's own text (Hud.tsx), so the line reads the same to a screen as it does to an eye. */
.gs-badge {
  margin-right: 4px; padding: 0 4px; border: 1px solid var(--gs-accent); border-radius: 3px;
  color: var(--gs-accent); font-size: 10px; line-height: 14px; letter-spacing: 0.04em;
  cursor: help;
}

.gs-btn {
  height: 26px;
  padding: 0 8px;
  font: inherit;
  color: var(--gs-text);
  background: var(--gs-panel-2);
  border: 1px solid var(--gs-border);
  border-radius: 6px;
  cursor: pointer;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: border-color 120ms ease, background-color 120ms ease;
}
.gs-btn:hover:not([disabled]) { border-color: var(--gs-accent); }
.gs-btn[aria-pressed="true"] { background: var(--gs-accent); border-color: var(--gs-accent); color: var(--gs-on-accent); }
.gs-btn[disabled], .gs-input[disabled], .gs-select[disabled], .gs-range[disabled], .gs-check[disabled], .gs-forces [aria-disabled="true"] { opacity: .45; cursor: not-allowed; }
.gs-btn:focus-visible, .gs-keymap-close:focus-visible, .gs-input:focus-visible, .gs-select:focus-visible, .gs-range:focus-visible, .gs-check:focus-visible { outline: 2px solid var(--gs-accent); outline-offset: 1px; }
.gs-input, .gs-select {
  height: 26px;
  width: 100%;
  padding: 0 6px;
  font: inherit;
  color: var(--gs-text);
  background: var(--gs-panel-2);
  border: 1px solid var(--gs-border);
  border-radius: 6px;
}
.gs-range { width: 100%; height: 26px; accent-color: var(--gs-accent); }
.gs-check { width: 24px; height: 24px; accent-color: var(--gs-accent); }

.gs-field { display: grid; grid-template-columns: 84px 1fr; align-items: center; gap: 6px; padding: 2px 8px; }
.gs-field-label { color: var(--gs-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.gs-form { display: flex; flex-direction: column; gap: 4px; padding: 4px 0 6px; }
.gs-section-body, .gs-results { display: flex; flex-direction: column; }
.gs-list { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; }
.gs-row { display: flex; gap: 4px; }
/* The Forces row is four buttons in a 280 px dock: a floor wide enough for the longest title
   so none is truncated to "Anim…", and a wrap so a fifth goes to a second line rather than to
   a sideways scroll the reader cannot see. */
.gs-forces .gs-row { flex-wrap: wrap; }
.gs-forces .gs-btn { flex: 0 0 auto; min-width: 62px; }
.gs-dock-body { overflow-x: hidden; }
.gs-row > * { flex: 1 1 0; min-width: 0; }
.gs-form > .gs-row, .gs-form > .gs-list { padding: 0 8px; }
.gs-form > .gs-btn { margin: 0 8px; }
.gs-reason { padding: 0 8px 6px; color: var(--gs-danger); }
.gs-field > .gs-reason { grid-column: 1 / -1; padding: 0; }
.gs-value { color: var(--gs-muted); font-variant-numeric: tabular-nums; }
.gs-dock-body { overflow-y: auto; }
/* The quick bar of a minimal chrome: three named choices, always in view above the controls. */
.gs-quick { display: flex; flex-direction: column; gap: 4px; padding: 6px 0; border-bottom: 1px solid var(--gs-border); }
.gs-section-head { display: flex; align-items: center; width: 100%; justify-content: space-between; background: transparent; border: 0; border-radius: 0; color: var(--gs-muted); text-align: left; }
.gs-section-body { padding-bottom: 6px; }
.gs-actions { display: flex; flex-direction: column; gap: 2px; }
.gs-action-title { padding: 2px 8px; color: var(--gs-muted); font-weight: 600; }
.gs-action { display: flex; flex-direction: column; }
.gs-action > .gs-btn { width: 100%; border-radius: 0; }

.gs-results { max-height: 180px; overflow-y: auto; border-top: 1px solid var(--gs-border); }
.gs-result { width: 100%; border: 0; border-radius: 0; text-align: left; }
.gs-search { display: flex; flex-direction: column; }
.gs-kv { display: grid; grid-template-columns: 60px 1fr; gap: 6px; padding: 1px 8px; }
.gs-kv-key { color: var(--gs-muted); }
.gs-kv-value, .gs-label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.gs-title { margin: 0; padding: 6px 8px; font-size: 12px; font-weight: 600; }
.gs-neighbours { display: flex; flex-wrap: wrap; gap: 4px; padding: 4px 8px 6px; }
.gs-legend { min-width: 180px; }
.gs-legend-row { display: grid; grid-template-columns: 10px 1fr auto; align-items: center; gap: 6px; padding: 1px 8px; }
.gs-swatch { width: 10px; height: 10px; border-radius: 2px; }
.gs-count { color: var(--gs-muted); font-variant-numeric: tabular-nums; }
.gs-hud-frame { font-variant-numeric: tabular-nums; }

.gs-log { flex: 1 1 auto; overflow-y: auto; padding: 4px 8px; }
.gs-entry { padding: 2px 0; }
.gs-line { display: grid; grid-template-columns: 1fr auto; gap: 8px; }
.gs-failed .gs-cmd { color: var(--gs-danger); }
.gs-failed .gs-line { color: var(--gs-danger); }
.gs-note, .gs-hint, .gs-detail { color: var(--gs-muted); }
.gs-candidates { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; padding: 4px 8px; border-top: 1px solid var(--gs-border); }
.gs-candidate { padding: 2px 6px; background: var(--gs-panel-2); border: 1px solid var(--gs-border); border-radius: 4px; }
.gs-more { color: var(--gs-muted); align-self: center; }
.gs-console-form { display: flex; gap: 6px; padding: 6px 8px; border-top: 1px solid var(--gs-border); }
.gs-busy { display: flex; align-items: center; gap: 8px; padding: 6px 8px; }
.gs-busy-name { flex: 1 1 auto; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.gs-alert { display: flex; flex-direction: column; gap: 2px; padding: 6px 8px; }
.gs-alert-head { display: flex; align-items: center; gap: 6px; }
.gs-alert-title { flex: 1 1 auto; color: var(--gs-danger); font-weight: 600; }

/* The progress strip: a thin bar across the top of the canvas, over the graph, under the panels.
   A work that reports no fraction of its own (a batch layout run) shows the whole strip at
   low opacity rather than a sweeping fill: a CSS animation here would recomposite the canvas
   under the panels on every frame, which is what this stylesheet avoids everywhere else. */
.gs-progress {
  position: absolute; top: 0; left: 0; right: 0; height: 3px;
  background: var(--gs-border); overflow: hidden; z-index: 2;
}
.gs-progress-fill { display: block; height: 100%; background: var(--gs-accent); transition: width .12s linear; }
.gs-progress-sweep { opacity: .45; transition: none; }
.gs-progress-label {
  position: absolute; top: 5px; right: 12px; color: var(--gs-muted);
  font: 11px/1 var(--gs-font);
}

/* The scrim takes the click that dismisses the menu; the canvas under it hears nothing. */
.gs-menu-scrim { position: absolute; inset: 0; pointer-events: auto; z-index: 4; }
.gs-menu { display: flex; flex-direction: column; min-width: 140px; padding: 4px; gap: 2px; z-index: 5; }
.gs-menu-item { min-height: 28px; text-align: left; }

/* The hover card lets every pointer event through: it must never take the hover it shows. */
.gs-card { pointer-events: none; max-width: 280px; padding: 6px 8px; z-index: 1; }
.gs-preview { display: flex; flex-direction: column; gap: 2px; padding: 4px 0; overflow-wrap: anywhere; }
.gs-preview-head { display: flex; align-items: baseline; gap: 6px; }
.gs-preview-icon { color: var(--gs-muted); }
.gs-preview-title { font-weight: 600; }
.gs-preview-text { margin: 0; color: var(--gs-muted); max-height: 12em; overflow: hidden; white-space: pre-wrap; }
.gs-open { align-self: flex-start; margin: 4px 8px; }

@media (prefers-reduced-motion: reduce) {
  .gs-btn { transition: none; }
}
`;
