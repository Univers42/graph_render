/**
 * The host's theme (`docs/contract/host-api.md`, "Theme"): the colours a page that embeds the
 * studio hands it, so the drawing sits in the page's own theme instead of the studio's.
 *
 * WHY a typed object and not CSS: the painter reads no stylesheet (`graph-render/src/theme.ts`),
 * and nothing a host supplies is ever put where a stylesheet could reach it (`studio.css.ts`).
 * Each colour goes to a canvas fill and nowhere else.
 */
import { isLightTheme } from "../../../graph-render/src/look/themes.ts";
import { rgbaOf } from "../../../graph-render/src/webgl2/colour.ts";
import { DARK_THEME, LIGHT_THEME, type Theme } from "../../../graph-render/src/theme.ts";

export const HOST_SCHEMES = ["light", "dark"] as const;
export type HostScheme = (typeof HOST_SCHEMES)[number];

/** The members of the painter's theme a host may set; the rest stay the studio's. */
export const HOST_COLOURS = ["background", "edge", "edgeLit", "ring", "rim", "label", "labelHalo"] as const;
export type HostColour = (typeof HOST_COLOURS)[number];

export interface HostTheme extends Readonly<Partial<Record<HostColour, string>>> {
  /** Which of the studio's two chromes and which of its two base themes the colours go over. */
  readonly scheme: HostScheme;
}

/** Whether the painter can read this colour. */
export type ColourCheck = (css: string) => boolean;

const MAX_COLOUR_LENGTH = 64;
/** What a colour never needs and a host string must not carry into a canvas or a log. */
const REFUSED = /url\(|var\(|expression/i;

/**
 * A check over a 2D context: the colour is set over two different reset values, and counts
 * only when both read back the same and `rgbaOf` reads that. An unparseable colour leaves the
 * reset value in place, so it reads back as two different colours and is refused; one reset
 * alone read it as black.
 *
 * Caveat: a colour the context accepts but reads back in a form `rgbaOf` does not know
 * (`oklch(...)`, `color(srgb ...)`) is refused, and its field keeps the studio's default. A host
 * resolves such a colour to `rgb()` or `rgba()` before it hands it over.
 */
export function colourCheckOf(ctx: { fillStyle: unknown } | null): ColourCheck {
  if (ctx === null) return () => false;
  const read = (reset: string, css: string): string => {
    ctx.fillStyle = reset;
    ctx.fillStyle = css;
    return String(ctx.fillStyle);
  };
  return (css) => {
    const over = read("#000000", css);
    return over === read("#ffffff", css) && rgbaOf(over) !== null;
  };
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isScheme(value: unknown): value is HostScheme {
  return HOST_SCHEMES.some((scheme) => scheme === value);
}

function colourOf(value: unknown, check: ColourCheck): string | null {
  if (typeof value !== "string") return null;
  const css = value.trim();
  if (css === "" || css.length > MAX_COLOUR_LENGTH || REFUSED.test(css)) return null;
  return check(css) ? css : null;
}

/**
 * What a host set as `theme`, read: `null` for null or undefined, and a `TypeError` for
 * anything that is not an object with a scheme, which is a host's bug and not a colour. A
 * colour that is missing, too long, not a colour or not readable by the painter is left out,
 * so its field keeps the studio's default rather than drawing black.
 */
export function readHostTheme(value: unknown, check: ColourCheck): HostTheme | null {
  if (value === null || value === undefined) return null;
  const scheme = isRecord(value) ? value["scheme"] : undefined;
  if (!isRecord(value) || !isScheme(scheme)) {
    throw new TypeError('<graph-studio> theme is null or an object with scheme "light" or "dark"');
  }
  const colours: Partial<Record<HostColour, string>> = {};
  for (const name of HOST_COLOURS) {
    const css = colourOf(value[name], check);
    if (css !== null) colours[name] = css;
  }
  return { scheme, ...colours };
}

/** Whether the chrome and the backdrop are the light ones: the host's scheme, else the picked theme's. */
export function isLightLook(appearance: { readonly theme: string }, host: HostTheme | null): boolean {
  return host === null ? isLightTheme(appearance.theme) : host.scheme === "light";
}

/**
 * The painter's theme under a host: the studio's own dark or light, with the host's colours
 * over it. The theme the user picked by name is not used while a host theme is set, and is
 * not changed by it either: it is in the settings, and this is not.
 */
export function hostedTheme(host: HostTheme): Theme {
  const { scheme, ...colours } = host;
  return { ...(scheme === "light" ? LIGHT_THEME : DARK_THEME), ...colours };
}
