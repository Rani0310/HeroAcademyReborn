// The Customize menu (the original's StoreViewController), in two levels,
// each a screen of the app (see app.ts and routes.ts):
//
//   the sections     - the four the original offers: Heroic Teams,
//                      Avatars, Uniform Color, Taunts
//   Uniform Colors   - where the player picks their home and away uniform
//                      out of PlayerColors.xml (section "color")
//
// Only Uniform Color leads anywhere real. The other three are toasts, the
// way the home screen's unbuilt buttons are: an avatar is shown on a
// player banner and nothing draws one yet, Heroic Teams is team select (a
// challenge infers its civ from the board - see civ.ts), and TauntPacks.xml
// is a store listing for a consumable spent when submitting a turn. Their
// art and strings are all here; what they'd set has nowhere to land.
//
// Both levels are built from index.html's #customize-template, which holds
// the markup of each; a screen unhides the level it shows.
import { lookupString } from "./strings.js";
import {
  colorChoices,
  loadPlayerColors,
  playerColor,
  setPlayerColorName,
  tintedMask,
  type PlayerColor,
} from "./player-colors.js";
import { PATHS } from "./config.js";
import type { Route } from "./routes.js";
import type { Screen } from "./screen-stack.js";
import { toaster } from "./toast.js";

const ASSET_ROOT = "HeroAcademySteam/data/UI";

/** What every press on these screens plays, back included, as the Customize page always has. */
const SELECT_SOUND = "sound/UI_Front_End_Select.mp3";

/**
 * The frame-and-fill pair a swatch is drawn from. Only the fill is loaded
 * here: the frame is a plain CSS background in index.html, while the fill
 * has to go through tintedMask() per color, exactly like a unit's costume -
 * it is the same `_Color` convention, on a UI asset rather than a
 * character one.
 *
 * Named -hd outright rather than going through puppet-loader's loadTexture
 * probe, the same way every other asset on these screens is named in the
 * CSS. That also keeps the whole puppet/animation stack out of a menu
 * screen that wants one PNG.
 */
const SWATCH_FILL = `${ASSET_ROOT}/ColorSwatch_Color-hd.png`;

/** Resolves once `url` has loaded, or to null if it never does. */
function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/**
 * Loads what the Uniform Colors screen draws with: PlayerColors.xml's
 * palettes, and the swatch fill they're tinted onto. The fill is the one
 * asset that screen cannot draw with CSS, so a miss is a real missing
 * asset, and fails the load rather than being papered over with a flat
 * rectangle.
 */
export async function loadUniformColors(): Promise<HTMLImageElement> {
  await loadPlayerColors(PATHS.playerColors);
  const fill = await loadImage(SWATCH_FILL);
  if (!fill) throw new Error(`swatch art not found: ${SWATCH_FILL}`);
  return fill;
}

/**
 * The avatar shown on the card cut into the left strip. AvatarPacks.xml's
 * Council Basic Pack is the one marked `<AlwaysUnlocked/>`, and Knight_v0
 * is its first entry - so this is the game's own default portrait, not a
 * pick invented here. There is no avatar selection yet (see the note at
 * the top), so it never changes.
 */
const DEFAULT_AVATAR = `${ASSET_ROOT}/Avatars/Knight_v0.jpg`;

/**
 * The four rows, labelled with the game's own strings. `opens` is null for
 * the three that aren't built - they toast instead.
 */
const SECTIONS: { key: string; opens: Route | null; toast: string }[] = [
  {
    key: "Heroic Teams",
    opens: null,
    toast: "Heroic Teams isn't built yet - challenges pick their own team.",
  },
  {
    key: "Avatars",
    opens: null,
    toast:
      "Avatars aren't built yet - there's no player banner to show one on.",
  },
  {
    key: "Uniform Color",
    opens: { screen: "customize", section: "color" },
    toast: "",
  },
  { key: "Taunts", opens: null, toast: "Taunts aren't built yet." },
];

/**
 * Which level a screen shows: the sections, or Uniform Colors - drawn with
 * `swatchFill`, what loadUniformColors loaded, or the error it failed with,
 * which the screen then shows.
 */
export type CustomizeLevel =
  | { section: null }
  | { section: "color"; swatchFill: HTMLImageElement | Error };

/** Where the screens' section buttons and back button lead. */
export interface CustomizeActions {
  open(route: Route): void;
  back(): void;
}

/**
 * Builds a Customize screen from `template` (index.html's
 * #customize-template), showing `level`. Presses sound through `pressSound`
 * (app.ts hands in sound.ts's playPressSound).
 */
export function createCustomizeScreen(
  template: HTMLTemplateElement,
  level: CustomizeLevel,
  actions: CustomizeActions,
  pressSound: (name: string) => void,
): Screen {
  const element = template.content.firstElementChild!.cloneNode(
    true,
  ) as HTMLElement;
  const find = <T extends HTMLElement>(selector: string) =>
    element.querySelector<T>(selector)!;
  const show = (selector: string) => {
    const shown = find(selector);
    shown.hidden = false;
    return shown;
  };
  const toast = toaster(find(".toast"));
  const title = find(".customize-title");
  const screen = { element, dispose: () => toast.dispose() };

  find(".customize-back").addEventListener("click", () => {
    pressSound(SELECT_SOUND);
    actions.back();
  });
  const help = (message: string) =>
    find(".customize-help").addEventListener("click", () => {
      pressSound(SELECT_SOUND);
      toast.show(message);
    });

  if (level.section === null) {
    title.textContent = lookupString("Customize");
    const list = show(".customize-sections");
    for (const { key, opens, toast: notBuilt } of SECTIONS) {
      const button = document.createElement("button");
      button.className = "customize-section";
      button.textContent = lookupString(key);
      button.addEventListener("click", () => {
        pressSound(SELECT_SOUND);
        if (opens) actions.open(opens);
        else toast.show(notBuilt);
      });
      list.append(button);
    }
    help("Uniform Color sets what your units wear on the board.");
    return screen;
  }

  // The Uniform Colors screen has art of its own behind it.
  element.classList.add("customize-colors");
  title.textContent = "Uniform Colors";
  help("Pick a color for each side; your units wear it on the board.");

  const card = show(".customize-avatar-card");
  card.querySelector(".customize-avatar")!.setAttribute("src", DEFAULT_AVATAR);
  card.querySelector(".customize-avatar-caption")!.textContent =
    "Current Avatar";

  show(".customize-color-panel");
  find(".customize-panel-title").textContent = lookupString("Custom Color");
  find(".customize-panel-blurb").textContent = lookupString(
    "Unlock the ability to customize your team's uniforms with any of the home and away colors.",
  );

  const fill = level.swatchFill;
  if (fill instanceof Error) {
    toast.show(`Failed to load the customize screen: ${fill.message}`);
    return screen;
  }
  const swatchTemplate = find<HTMLTemplateElement>(
    "template.customize-swatch-template",
  );

  /**
   * One swatch: the tinted chip, the socket under it, and the click that
   * makes it this side's pick. `onPick` re-renders the whole row rather
   * than toggling two sockets, which keeps "exactly one is lit" a property
   * of the render instead of something two handlers have to agree on.
   */
  const addSwatch = (
    group: HTMLElement,
    color: PlayerColor,
    selected: boolean,
    onPick: () => void,
  ): void => {
    const swatch = swatchTemplate.content.firstElementChild!.cloneNode(
      true,
    ) as HTMLElement;
    swatch.setAttribute("aria-checked", String(selected));
    swatch.setAttribute("aria-label", color.name);
    swatch.title = color.name;

    const tinted = tintedMask(fill, color);
    if (tinted) swatch.querySelector(".customize-chip")!.append(tinted);

    swatch.addEventListener("click", () => {
      pressSound(SELECT_SOUND);
      onPick();
    });
    group.append(swatch);
  };

  /**
   * One side's row of five. The first color is free and sits on its own;
   * the other four are grouped inside the ColorBox panel, which is the
   * original's own split between the default uniform and the
   * HA_UNIFORM_COLORS unlock (see PlayerColors.xml's SKU). Everything is
   * pickable here - there is no store - so the box is a grouping, not a
   * lock.
   */
  const renderRow = (player: number): void => {
    const row = find(`.customize-color-row[data-row="${player}"]`);
    for (const group of row.querySelectorAll(".customize-swatch-group")) {
      group.remove();
    }

    const current = playerColor(player);
    const free = document.createElement("div");
    free.className = "customize-swatch-group";
    const boxed = document.createElement("div");
    boxed.className = "customize-swatch-group boxed";
    boxed.setAttribute("role", "radiogroup");
    row.append(free, boxed);

    colorChoices(player).forEach((color, i) => {
      addSwatch(
        i === 0 ? free : boxed,
        color,
        color.name === current?.name,
        () => {
          setPlayerColorName(player, color.name);
          renderRow(player);
        },
      );
    });
  };

  for (const [player, key] of [
    [0, "Home Color"],
    [1, "Away Color"],
  ] as const) {
    find(
      `.customize-color-row[data-row="${player}"] .customize-row-label`,
    ).textContent = lookupString(key);
  }
  /**
   * Both rows, lit from the saved picks. Drawn again every time the screen
   * is shown: the picks are kept on this browser, so another tab may have
   * changed them while it was covered.
   */
  const renderRows = () => {
    renderRow(0);
    renderRow(1);
  };
  renderRows();
  return { ...screen, onShow: renderRows };
}
