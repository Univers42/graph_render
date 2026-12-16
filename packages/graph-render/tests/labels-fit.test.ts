import assert from "node:assert/strict";
import { test } from "node:test";

import { IDENTITY, fitCamera } from "../src/camera.ts";
import { fitScaleOf } from "../src/canvas2d/loop.ts";
import { DEFAULT_POLICY, LABEL_HEIGHT, type LabelInput, followLabels, newLabelPlan, occupancyFor, planLabels } from "../src/labels.ts";
import { styleFrom } from "../src/style.ts";

/** `count` weightless nodes on a 64 px grid, so no label loses its place to another. */
function spread(count: number, patch: Partial<LabelInput>): LabelInput {
  const style = styleFrom({
    labels: Array.from({ length: count }, (_, i) => `n${i}`), weights: new Float32Array(count),
    colours: new Uint16Array(count), palette: ["a"],
  });
  const scale = patch.camera?.scale ?? 1;
  return {
    style, x: Float32Array.from({ length: count }, (_, i) => (20 + (i % 12) * 64) / scale),
    y: Float32Array.from({ length: count }, (_, i) => (20 + Math.floor(i / 12) * 40) / scale),
    extent: style.radius, camera: IDENTITY, viewport: { width: 800, height: 600 }, lit: null, policy: DEFAULT_POLICY,
    widthOf: () => 20, height: LABEL_HEIGHT,
    ...patch,
  };
}

function alphas(given: LabelInput): number[] {
  const plan = newLabelPlan(given.policy.budget);
  planLabels(given, plan, occupancyFor(given.viewport));
  return [...plan.alpha.subarray(0, plan.count)];
}

const FIT = 1.2;
const atFit = { camera: { ...IDENTITY, scale: FIT }, fitScale: FIT };

test("a graph within the label budget is fully named at the fitted view", () => {
  const without = alphas(spread(13, { camera: atFit.camera }));
  assert.ok(without.every((alpha) => alpha < 0.2), `no fit scale given keeps the zoom fade: ${without.join(",")}`);
  assert.deepEqual(alphas(spread(13, atFit)), new Array(13).fill(1));
});

test("zoomed out past the fit, the same graph fades and then loses its labels", () => {
  const faded = alphas(spread(13, { camera: { ...IDENTITY, scale: FIT * 0.8 }, fitScale: FIT }));
  assert.ok(faded.length === 13 && faded.every((alpha) => alpha > 0 && alpha < 1), faded.join(","));
  assert.deepEqual(alphas(spread(13, { camera: { ...IDENTITY, scale: FIT * 0.5 }, fitScale: FIT })), []);
});

test("a graph over the label budget keeps the zoom fade at the fitted view", () => {
  const crowd = DEFAULT_POLICY.budget + 1;
  assert.deepEqual(alphas(spread(crowd, atFit)), alphas(spread(crowd, { camera: atFit.camera })));
});

test("a fit closer than the fade's own threshold changes nothing", () => {
  const close = { camera: { ...IDENTITY, scale: 1.3 } };
  assert.deepEqual(alphas(spread(13, { ...close, fitScale: 2 })), alphas(spread(13, close)));
});

test("the text-fade slider still moves the labels of a small graph", () => {
  const late = alphas(spread(13, { ...atFit, policy: { ...DEFAULT_POLICY, fade: 0.5 } }));
  assert.ok(late.length === 13 && late.every((alpha) => alpha > 0 && alpha < 1), late.join(","));
});

test("a followed plan uses the same rule as a laid-out one", () => {
  const given = spread(13, atFit);
  const plan = newLabelPlan(given.policy.budget);
  planLabels(given, plan, occupancyFor(given.viewport));
  followLabels(given, plan);
  assert.deepEqual([...plan.alpha.subarray(0, plan.count)], new Array(13).fill(1));
});

test("the frame loop measures the fit for a graph within the label budget only", () => {
  const viewport = { width: 800, height: 600 };
  const bounds = { minX: -300, minY: -200, maxX: 300, maxY: 200 };
  const small = { scene: { style: { rank: new Uint32Array(13) }, bounds }, policy: DEFAULT_POLICY, viewport, safe: null };
  assert.equal(fitScaleOf(small), fitCamera(bounds, viewport).scale);
  const safe = { x: 300, y: 0, width: 400, height: 300 };
  assert.equal(fitScaleOf({ ...small, safe }), fitCamera(bounds, viewport, { area: safe }).scale);
  // A live frame's bounds are an O(n) scan: over the budget they are not read at all.
  const crowd = {
    style: { rank: new Uint32Array(DEFAULT_POLICY.budget + 1) },
    get bounds(): never { throw new Error("the bounds were read"); },
  };
  assert.equal(fitScaleOf({ ...small, scene: crowd }), undefined);
});
