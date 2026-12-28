// The Customize menu (the original's StoreViewController), in levels, each
// a screen of the app (see app.ts and routes.ts):
//
//   the sections     - the four the original offers: Heroic Teams,
//                      Avatars, Uniform Color, Taunts
//   Avatars          - the packs avatars come in, out of AvatarPacks.xml
//                      (section "avatars")
//   Select Avatar    - one pack's avatars, where the player picks theirs
//                      (section "avatars" with a pack)
//   Uniform Colors   - where the player picks their home and away uniform
//                      out of PlayerColors.xml (section "color")
//
// What's picked is kept on the player's account by the games server - so
// they have to be signed in, and their opponents see it.
//
// The other two sections are toasts, the way the home screen's unbuilt
// buttons are: Heroic Teams is team select (a challenge infers its civ from
// the board - see civ.ts), and TauntPacks.xml is a store listing for a
// consumable spent when submitting a turn. Their art and strings are all
// here.
//
// Every level is built from index.html's #customize-template, which holds
// the markup of each; a screen unhides the level it shows.
import {
  DEFAULT_AVATAR,
  hdArt,
  loadAvatarPacks,
  showAvatar,
  type AvatarPack,
} from "./avatars.js";
import { lookupString } from "./strings.js";
import {
  colorChoices,
  loadPlayerColors,
  playerColor,
  tintedMask,
  type PlayerColor,
} from "./player-colors.js";
import { PATHS } from "./config.js";
import type { Colors } from "./online.js";
import type { Screen } from "./screen-stack.js";
import { toaster } from "./toast.js";

const ASSET_ROOT = "HeroAcademySteam/data/UI";

/** What the presses on these screens play, back included, as the Customize page always has. */
const SELECT_SOUND = "sound/UI_Front_End_Select.mp3";

/** What news plays instead: the original's newsButtonPressed (re/README.md "iOS challenge-list press sounds"). */
const NEWS_SOUND = "sound/Generic_Push_Button.mp3";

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

/** The player's picks as the server has them: their uniform colours, and their avatar (null for the one every player starts with). */
export interface PlayerPicks {
  colors: Colors;
  avatar: string | null;
}

/** What the Uniform Colors screen draws: the swatch fill, and the player's picks. */
export interface UniformColors {
  fill: HTMLImageElement;
  picks: PlayerPicks;
}

/** What a pack of avatars' screen draws: the pack, and the player's picks. */
export interface SelectAvatar {
  pack: AvatarPack;
  picks: PlayerPicks;
}

/**
 * Loads what the Uniform Colors screen draws with: PlayerColors.xml's
 * palettes, the swatch fill they're tinted onto, and the player's picks,
 * through `fetchPicks` (app.ts asks the games server). The fill is the one
 * asset that screen cannot draw with CSS, so a miss is a real missing
 * asset, and fails the load rather than being papered over with a flat
 * rectangle; picks that can't be fetched fail it too.
 */
export async function loadUniformColors(
  fetchPicks: () => Promise<PlayerPicks>,
): Promise<UniformColors> {
  const [, fill, picks] = await Promise.all([
    loadPlayerColors(PATHS.playerColors),
    loadImage(SWATCH_FILL),
    fetchPicks(),
  ]);
  if (!fill) throw new Error(`swatch art not found: ${SWATCH_FILL}`);
  return { fill, picks };
}

/**
 * Loads what the screen of the avatar pack `id` draws with: the pack,
 * PlayerColors.xml's palettes, for the colour its avatars are in, and the
 * player's picks, through `fetchPicks` as for Uniform Colors. A pack there
 * isn't (an address typed wrong) fails the load.
 */
export async function loadSelectAvatar(
  id: string,
  fetchPicks: () => Promise<PlayerPicks>,
): Promise<SelectAvatar> {
  const [packs, , picks] = await Promise.all([
    loadAvatarPacks(PATHS.avatarPacks),
    loadPlayerColors(PATHS.playerColors),
    fetchPicks(),
  ]);
  const pack = packs.find((one) => one.id === id);
  if (!pack) throw new Error(`no such avatar pack: ${id}`);
  return { pack, picks };
}

/** An avatar's size in its pack at most, the gap between two, and the width a row of them has, in -hd pixels: 100, 4 and 360 points (getAvatarSize, re/README.md "iOS Avatars screens"). */
const AVATAR_SIZE = 200;
const AVATAR_GAP = 8;
const AVATAR_ROW_WIDTH = 720;

/** The most avatars a pack shows in one row. */
const AVATAR_ROW_MAX = 5;

/**
 * How a pack's avatars are laid out: in one row, or over five in two, the
 * second taking the odd one; and all at one size, the largest that fits
 * the longer row in its width.
 */
export function avatarRows(avatars: readonly string[]): {
  rows: string[][];
  size: number;
} {
  const half = Math.floor(avatars.length / 2);
  const rows =
    avatars.length > AVATAR_ROW_MAX
      ? [avatars.slice(0, half), avatars.slice(half)]
      : [avatars.slice()];
  const most = rows.at(-1)!.length;
  const fits = Math.floor((AVATAR_ROW_WIDTH - AVATAR_GAP * (most - 1)) / most);
  return { rows, size: Math.min(AVATAR_SIZE, fits) };
}

/**
 * The four rows, labelled with the game's own strings: the section each
 * opens, or what the two that aren't built say instead.
 */
const SECTIONS: (
  { key: string; opens: CustomizeSection } | { key: string; toast: string }
)[] = [
  {
    key: "Heroic Teams",
    toast: "Heroic Teams isn't built yet - challenges pick their own team.",
  },
  { key: "Avatars", opens: "avatars" },
  { key: "Uniform Color", opens: "color" },
  { key: "Taunts", toast: "Taunts aren't built yet." },
];

/** A section that's built, as its address names it (routes.ts). */
export type CustomizeSection = "avatars" | "color";

/**
 * Which level a screen shows: the sections, Uniform Colors, the packs of
 * avatars, or one of them - each but the first drawn from what was loaded
 * for it (loadUniformColors, loadAvatarPacks, loadSelectAvatar), or showing
 * the error that failed with.
 */
export type CustomizeLevel =
  | { section: null }
  | { section: "color"; loaded: UniformColors | Error }
  | { section: "avatars"; loaded: AvatarPack[] | Error }
  | { section: "avatar-pack"; loaded: SelectAvatar | Error };

/** What the screens' buttons ask the rest of the app to do. */
export interface CustomizeActions {
  /**
   * Opens a section - signing in first, as what's picked there is kept on
   * the player's account. Answers with anything the player should be told
   * (a sign-in that didn't work out).
   */
  open(section: CustomizeSection): Promise<string | undefined>;
  /** Opens a pack of avatars, by its id. */
  openPack(id: string): void;
  /**
   * Keeps the player's picks on their account, both at once. Answers with
   * why not, if they couldn't be kept.
   */
  saveColors(picks: Colors): Promise<string | undefined>;
  /** Keeps the player's avatar on their account. Answers with why not, if it couldn't be kept. */
  saveAvatar(avatar: string): Promise<string | undefined>;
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
  const title = find(".navbar-title");
  const screen = { element, dispose: () => toast.dispose() };

  find(".navbar-back").addEventListener("click", () => {
    pressSound(SELECT_SOUND);
    actions.back();
  });
  find(".navbar-news").addEventListener("click", () => {
    pressSound(NEWS_SOUND);
    toast.show("News isn't built yet.");
  });

  if (level.section === null) {
    title.textContent = lookupString("Customize");
    const list = show(".customize-sections");
    for (const section of SECTIONS) {
      const button = document.createElement("button");
      button.className = "customize-section";
      button.textContent = lookupString(section.key);
      button.addEventListener("click", () => {
        pressSound(SELECT_SOUND);
        if ("toast" in section) toast.show(section.toast);
        else {
          void actions.open(section.opens).then((problem) => {
            if (problem !== undefined) toast.show(problem);
          });
        }
      });
      list.append(button);
    }
    return screen;
  }

  for (const rail of element.querySelectorAll<HTMLElement>(".navbar-rail")) {
    rail.hidden = false;
  }
  /** Whether what the level draws with failed to load: if so, says why. */
  const failed = <T>(loaded: T | Error): loaded is Error => {
    if (!(loaded instanceof Error)) return false;
    toast.show(`Failed to load the customize screen: ${loaded.message}`);
    return true;
  };

  if (level.section === "avatars") {
    element.classList.add("customize-packs");
    title.textContent = lookupString("Avatars");
    if (failed(level.loaded)) return screen;
    const list = show(".customize-pack-list");
    const rowTemplate = find<HTMLTemplateElement>(
      "template.customize-pack-template",
    );
    /** One row: `icon` is its picture, by its path under data/. */
    const addRow = (name: string, description: string, icon: string) => {
      const row = rowTemplate.content.firstElementChild!.cloneNode(
        true,
      ) as HTMLButtonElement;
      row.querySelector<HTMLImageElement>(".customize-pack-icon")!.src =
        PATHS.data(hdArt(icon));
      row.querySelector(".customize-pack-name")!.textContent = name;
      row.querySelector(".customize-pack-description")!.textContent =
        description;
      list.append(row);
      return row;
    };
    for (const pack of level.loaded) {
      addRow(pack.name, pack.description, pack.icon).addEventListener(
        "click",
        () => {
          pressSound(SELECT_SOUND);
          actions.openPack(pack.id);
        },
      );
    }
    // Under them, the original promises more. It opens nothing.
    addRow(
      lookupString("Coming Soon..."),
      lookupString("Check back here for new avatar packs!"),
      "UI/ComingSoon-RaceIcon.png",
    ).disabled = true;
    return screen;
  }

  // The other two have art of their own behind them, with a card on it for
  // the player's avatar, in their primary colour, their home pick.
  element.classList.add("customize-interior");
  const card = show(".customize-avatar-card");
  const avatar = find(".customize-avatar");
  card.querySelector(".customize-avatar-caption")!.textContent =
    "Current Avatar";
  const tint = (box: HTMLElement, home: string | null) => {
    const { r, g, b } = playerColor(0, [home])!;
    box.style.setProperty("--team-colour", `rgb(${r}, ${g}, ${b})`);
  };

  if (level.section === "avatar-pack") {
    title.textContent = lookupString("Select Avatar");
    if (failed(level.loaded)) return screen;
    const { pack, picks } = level.loaded;
    const panel = show(".customize-avatar-panel");
    find(".customize-pack-title").textContent = pack.name;
    find(".customize-pack-blurb").textContent = pack.longDescription;
    tint(avatar, picks.colors.home);

    /** The avatar shown as picked, and the last the server said it kept: what one it refuses goes back to. */
    let shown = picks.avatar ?? DEFAULT_AVATAR;
    let kept = shown;
    const buttons = new Map<string, HTMLElement>();
    const render = () => {
      showAvatar(avatar, shown);
      for (const [name, button] of buttons) {
        button.setAttribute("aria-checked", String(name === shown));
      }
    };
    /** `name` picked: shown at once, then kept on the player's account. */
    const pick = (name: string) => {
      shown = name;
      render();
      void actions.saveAvatar(name).then((problem) => {
        if (problem === undefined) {
          kept = name;
          return;
        }
        toast.show(problem);
        shown = kept;
        render();
      });
    };

    const { rows, size } = avatarRows(pack.avatars);
    panel.style.setProperty("--size", String(size));
    const buttonTemplate = find<HTMLTemplateElement>(
      "template.customize-pick-template",
    );
    for (const names of rows) {
      const row = document.createElement("div");
      row.className = "customize-pick-row";
      for (const name of names) {
        const button = buttonTemplate.content.firstElementChild!.cloneNode(
          true,
        ) as HTMLElement;
        // "Knight_v1.jpg" is a Knight: the avatars have no other names.
        button.setAttribute("aria-label", name.replace(/_.*/, ""));
        const picture = button.querySelector<HTMLElement>(
          ".customize-pick-avatar",
        )!;
        showAvatar(picture, name);
        tint(picture, picks.colors.home);
        button.addEventListener("click", () => {
          pressSound(SELECT_SOUND);
          pick(name);
        });
        buttons.set(name, button);
        row.append(button);
      }
      find(".customize-picks").append(row);
    }
    render();
    return screen;
  }

  title.textContent = "Uniform Colors";
  show(".customize-color-panel");
  find(".customize-panel-title").textContent = lookupString("Custom Color");
  find(".customize-panel-blurb").textContent = lookupString(
    "Unlock the ability to customize your team's uniforms with any of the home and away colors.",
  );

  if (failed(level.loaded)) return screen;
  const { fill, picks } = level.loaded;
  showAvatar(avatar, picks.avatar);
  /** The picks shown, and the last the server said it kept: what a pick it refuses goes back to. */
  let shown = picks.colors;
  let kept = picks.colors;
  const sides = ["home", "away"] as const;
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

    const current = playerColor(player, [shown.home, shown.away])!;
    if (player === 0) tint(avatar, shown.home);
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
        color.name === current.name,
        () => pick(player, color.name),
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
  const renderRows = () => {
    renderRow(0);
    renderRow(1);
  };

  /**
   * `player`'s side picked in `name`: shown at once, then kept on their
   * account. One the server won't keep says why, and the rows go back to
   * the last picks it did.
   */
  const pick = (player: number, name: string) => {
    shown = { ...shown, [sides[player]!]: name };
    renderRow(player);
    void actions.saveColors(shown).then((problem) => {
      if (problem === undefined) {
        kept = shown;
        return;
      }
      toast.show(problem);
      shown = kept;
      renderRows();
    });
  };

  renderRows();
  return screen;
}
