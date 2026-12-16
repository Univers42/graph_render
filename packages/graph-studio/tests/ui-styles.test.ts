// The stylesheet the shadow root carries: what may not be in it, and what must be.
import assert from "node:assert/strict";
import { test } from "node:test";

import { STUDIO_CSS } from "../src/styles/studio.css.ts";

const PLAIN = STUDIO_CSS.replace(/\/\*[\s\S]*?\*\//g, "");

/** Everything written before a `{`: a selector, or the prelude of a nested rule. */
const SELECTORS: readonly string[] = [...PLAIN.matchAll(/([^{}]+)\{/g)].map((found) => found[1] ?? "");

const CLASS_NAME = /\.([A-Za-z_][\w-]*)/g;

test("nothing in the stylesheet makes the browser recomposite the drawing", () => {
  assert.ok(!PLAIN.includes("backdrop-filter"), "a backdrop-filter blurs what is behind the panel");
  assert.ok(!PLAIN.includes("filter"), "a filter is one too");
  assert.ok(!PLAIN.includes("@keyframes"), "an animation that runs on its own is never what a panel needs");
  assert.ok(!PLAIN.includes("animation"), "the same for the shorthand");
});

test("every class selector starts with gs-, so the chrome cannot reach the host's", () => {
  const names = SELECTORS.flatMap((selector) => [...selector.matchAll(CLASS_NAME)].map((found) => found[1] ?? ""));
  assert.ok(names.length > 20, `only ${names.length} class selectors in the stylesheet`);
  assert.deepEqual(names.filter((name) => !name.startsWith("gs-")), []);
});

const OWN = ["panel", "panel-2", "border", "text", "muted", "accent", "on-accent", "danger", "radius", "shadow", "font"];

test("the two themes are the custom properties the panels read, the host's first", () => {
  assert.match(STUDIO_CSS, /\.gs-chrome\s*\{[^}]*--gs-panel:\s*var\(--graph-studio-panel,\s*#1e1e22\)/);
  assert.match(STUDIO_CSS, /\.gs-chrome\[data-theme="light"\][^{]*\{[^}]*--gs-panel:\s*var\(--graph-studio-panel,\s*#f6f6f4\)/);
  for (const name of OWN) {
    assert.ok(STUDIO_CSS.includes(`--gs-${name}: var(--graph-studio-${name}, `), `--gs-${name} does not read the host's first`);
  }
  assert.match(STUDIO_CSS, /@media \(prefers-reduced-motion: reduce\)/);
});

test("no colour is written outside the properties a host can set", () => {
  const rules = PLAIN.replace(/--gs-[\w-]+:[^;]+;/g, "");
  assert.deepEqual(rules.match(/#[0-9a-fA-F]{3,8}\b|rgba?\(/g) ?? [], []);
});

test("what is hidden is not displayed, whatever its class says about display", () => {
  assert.match(PLAIN, /\.gs-chrome \[hidden\]\s*\{\s*display:\s*none\s*!important;?\s*\}/);
});

test("a section header is a row with its caret at the far end, and a long list takes two columns", () => {
  assert.match(PLAIN, /\.gs-section-head\s*\{[^}]*display:\s*flex[^}]*justify-content:\s*space-between/);
  assert.match(PLAIN, /\.gs-list\s*\{[^}]*display:\s*grid[^}]*grid-template-columns:\s*1fr 1fr/);
});

test("the chrome lets the canvas through: the root takes no pointer, the panels take it back", () => {
  const root = SELECTORS.join(" ").includes(".gs-chrome");
  assert.ok(root);
  assert.match(STUDIO_CSS, /\.gs-chrome\s*\{[^}]*pointer-events:\s*none/);
  assert.match(STUDIO_CSS, /\.gs-panel\s*\{[^}]*pointer-events:\s*auto/);
});
