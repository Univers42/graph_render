// The host's theme: what is read from a host's value, what is refused, and that it is drawn
// over the picked theme without ever becoming a setting (host-api.md, "Theme").
import assert from "node:assert/strict";
import { test } from "node:test";

import { DARK_THEME, LIGHT_THEME } from "../../graph-render/src/theme.ts";
import { type HostTheme, colourCheckOf, hostedTheme, isLightLook, readHostTheme } from "../src/host/theme.ts";
import { themeOf } from "../src/studio/pipeline/theme.ts";
import { DEFAULT_SETTINGS } from "../src/state/settings.ts";
import { desk, refusingClient } from "./desk.ts";

/** What a canvas does with `fillStyle`: a colour it knows is kept normalised, any other value changes nothing. */
function fakeContext(known: Readonly<Record<string, string>>): { fillStyle: unknown } {
  let held = "#000000";
  return {
    get fillStyle(): unknown {
      return held;
    },
    set fillStyle(value: unknown) {
      if (typeof value === "string" && Object.hasOwn(known, value)) held = known[value] ?? held;
    },
  };
}

const CANVAS = fakeContext({
  "#000000": "#000000", "#ffffff": "#ffffff", black: "#000000", "#ff0000": "#ff0000",
  "rgba(1, 2, 3, 0.5)": "rgba(1, 2, 3, 0.5)", "oklch(0.7 0.1 200)": "oklch(0.7 0.1 200)",
});
const check = colourCheckOf(CANVAS);
const all = (): boolean => true;

test("a colour counts when it reads back the same over two resets and the painter can read it", () => {
  assert.equal(check("#ff0000"), true);
  assert.equal(check("rgba(1, 2, 3, 0.5)"), true);
  assert.equal(check("black"), true, "black is a colour, not the reset value showing through");
  assert.equal(check("not-a-colour"), false, "an unparseable colour leaves each reset in place");
  assert.equal(check("oklch(0.7 0.1 200)"), false, "the context keeps it, the painter cannot read it");
});

test("with no 2D context no colour counts, so every field keeps the studio's default", () => {
  assert.deepEqual(readHostTheme({ scheme: "dark", background: "#ff0000" }, colourCheckOf(null)), { scheme: "dark" });
});

test("null and undefined are no theme; anything else without a scheme is the host's bug", () => {
  assert.equal(readHostTheme(null, all), null);
  assert.equal(readHostTheme(undefined, all), null);
  for (const bad of ["dark", 3, [], {}, { scheme: "blue" }, { background: "#ff0000" }]) {
    assert.throws(() => readHostTheme(bad, all), TypeError, JSON.stringify(bad));
  }
});

test("a field is kept only as a short colour that carries nothing a colour never needs", () => {
  const read = readHostTheme({
    scheme: "light", background: " #ff0000 ", edge: "url(https://example.test/x)", edgeLit: "var(--accent)",
    ring: "expression(1)", rim: "#".padEnd(65, "f"), label: 7, labelHalo: "", labelFont: "Comic Sans", dimAlpha: 0,
  }, all);
  assert.deepEqual(read, { scheme: "light", background: "#ff0000" });
  assert.deepEqual(readHostTheme({ scheme: "dark", label: "not-a-colour", ring: "#ff0000" }, check), { scheme: "dark", ring: "#ff0000" });
});

test("the host's colours go over the studio's own theme of that scheme", () => {
  assert.deepEqual(hostedTheme({ scheme: "dark" }), DARK_THEME);
  assert.deepEqual(hostedTheme({ scheme: "light", label: "#ff0000" }), { ...LIGHT_THEME, label: "#ff0000" });
  assert.equal(isLightLook({ theme: "dark" }, { scheme: "light" }), true);
  assert.equal(isLightLook({ theme: "light" }, null), true);
  assert.equal(isLightLook({ theme: "light" }, { scheme: "dark" }), false);
});

test("the user's backdrop still goes over a host theme, in the host's scheme", () => {
  const flat = themeOf({ ...DEFAULT_SETTINGS.appearance, background: "flat" }, { scheme: "light", background: "#ff0000" });
  assert.equal(flat.background, "#ff0000");
  assert.equal(flat.backdrop?.mode, "flat");
});

test("a host theme is drawn over the picked theme and never enters the settings (EB10)", async () => {
  const { studio, seen } = desk(refusingClient());
  await studio.dispatch("appearance.theme", { name: "light" });
  const picked = seen.themes.at(-1);
  const settings = studio.store.get().settings;
  const host: HostTheme = { scheme: "dark", background: "#101820", label: "#eeeeee" };

  studio.retheme(host);
  assert.deepEqual(seen.themes.at(-1), { ...DARK_THEME, background: "#101820", label: "#eeeeee" });
  assert.deepEqual(studio.store.get().settings, settings, "the saved look is untouched");
  assert.equal(JSON.stringify(studio.store.get().settings).includes("#101820"), false);

  const drawn = seen.themes.length;
  studio.retheme(host);
  assert.equal(seen.themes.length, drawn, "the same theme again repaints nothing");

  studio.retheme(null);
  assert.deepEqual(seen.themes.at(-1), picked, "null draws the theme the user picked, exactly");
  assert.deepEqual(studio.store.get().settings, settings);
});

test("a theme the user picks under a host theme is kept for later and not drawn now", async () => {
  const { studio, seen } = desk(refusingClient());
  studio.retheme({ scheme: "dark", background: "#101820" });
  await studio.dispatch("appearance.theme", { name: "light" });
  assert.equal(seen.themes.at(-1)?.background, "#101820");
  assert.equal(studio.store.get().settings.appearance.theme, "light");
  studio.retheme(null);
  assert.equal(seen.themes.at(-1)?.background, LIGHT_THEME.background);
});
