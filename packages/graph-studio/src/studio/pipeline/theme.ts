/**
 * The theme the view is given: the one the user picked by name, or the host's over the studio's
 * own while a host theme is set (`host/theme.ts`). Held to recognise the call that changes
 * nothing, so an unchanged look costs the view no repaint.
 */
import { type BackgroundMode, backdropTheme } from "../../../../graph-render/src/look/backdrop.ts";
import { themeNamed } from "../../../../graph-render/src/look/themes.ts";
import type { Theme } from "../../../../graph-render/src/theme.ts";
import type { View } from "../../../../graph-render/src/view.ts";
import { type HostTheme, hostedTheme, isLightLook } from "../../host/theme.ts";
import type { Appearance } from "../../state/settings.ts";

interface Shown {
  readonly theme: string;
  readonly background: BackgroundMode;
  readonly host: HostTheme | null;
}

export function themeOf(appearance: Pick<Appearance, "theme" | "background">, host: HostTheme | null): Theme {
  const base = host === null ? themeNamed(appearance.theme) : hostedTheme(host);
  return backdropTheme(base, appearance.background, isLightLook(appearance, host));
}

export type ShowTheme = (appearance: Appearance, host: HostTheme | null) => void;

export function createThemer(view: Pick<View, "setTheme">): ShowTheme {
  let shown: Shown | null = null;
  return (appearance, host) => {
    const { theme, background } = appearance;
    if (shown !== null && shown.theme === theme && shown.background === background && shown.host === host) return;
    shown = { theme, background, host };
    view.setTheme(themeOf(appearance, host));
  };
}
