/**
 * The quick bar of a minimal chrome: the three things a reader changes about a graph before
 * anything else — its shape, what its colours mean, what its sizes mean — as named choices that
 * stay in view while the controls under them are shut.
 *
 * Each choice runs the action the full controls run (`layout.run`, `appearance.colour`,
 * `appearance.size`), so the bar keeps no state of its own and is no second way to the motor.
 */
import type { ReactElement } from "react";

import type { StudioState } from "../state/model.ts";
import type { COLOUR_BY, SIZE_BY } from "../state/settings.ts";
import type { Studio } from "../studio/studio.ts";

type Named = readonly (readonly [id: string, name: string])[];

/**
 * The layouts a reader can tell apart by name. The catalogue's other fifty are still under
 * "Layout" in the controls, and one of those shows here as "Custom".
 */
const SHAPES: Named = [
  ["layout.forceatlas2.barnes_hut", "Organic"],
  ["layout.tree.tidy", "Tree"],
  ["layout.circular.radial", "Radial"],
  ["layout.circular.ring", "Circle"],
  ["layout.grid", "Grid"],
  ["layout.forceatlas2.3d", "3D"],
];

const COLOURS: Readonly<Record<(typeof COLOUR_BY)[number], string>> = {
  group: "Group", kind: "Kind", tag: "Tag", db: "Database", analysis: "Analysis", none: "One colour",
};

const SIZES: Readonly<Record<(typeof SIZE_BY)[number], string>> = {
  weight: "Weight", degree: "Links", analysis: "Analysis", uniform: "Same size",
};

/** The named shapes the motor offers, and the drawn layout first when it is none of them. */
export function shapesOf(state: Pick<StudioState, "catalog" | "settings">): Named {
  const offered = state.catalog?.layouts ?? [];
  const drawn = state.settings.layout;
  const named = SHAPES.filter(([id]) => offered.includes(id) || id === drawn);
  return named.some(([id]) => id === drawn) ? named : [[drawn, "Custom"], ...named];
}

interface ChoiceProps {
  readonly title: string;
  readonly value: string;
  readonly options: Named;
  readonly disabled: boolean;
  readonly onPick: (value: string) => void;
}

function Choice(props: ChoiceProps): ReactElement {
  const { title, value, options, disabled, onPick } = props;
  return (
    <label className="gs-field">
      <span className="gs-field-label">{title}</span>
      <select className="gs-select" value={value} disabled={disabled} onChange={(event) => onPick(event.currentTarget.value)}>
        {options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select>
    </label>
  );
}

export interface QuickBarProps {
  readonly studio: Studio;
  readonly state: StudioState;
}

export function QuickBar(props: QuickBarProps): ReactElement {
  const { studio, state } = props;
  const { appearance, layout } = state.settings;
  // A shape is a run of the motor, and the motor has nothing to lay out before a graph is loaded.
  const empty = state.graph === null;
  return (
    <div className="gs-quick">
      <Choice title="Shape" value={layout} options={shapesOf(state)} disabled={empty} onPick={(id) => void studio.dispatch("layout.run", { id })} />
      <Choice title="Colour by" value={appearance.colourBy} options={Object.entries(COLOURS)} disabled={false} onPick={(by) => void studio.dispatch("appearance.colour", { by })} />
      <Choice title="Size by" value={appearance.sizeBy} options={Object.entries(SIZES)} disabled={false} onPick={(by) => void studio.dispatch("appearance.size", { by })} />
    </div>
  );
}
