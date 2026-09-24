// The Customize menu, in two levels driven by one page (same shape as
// challenges.ts):
//
//   customize.html                - the four sections the original offers:
//                                   Heroic Teams, Avatars, Uniform Color,
//                                   Taunts
//   customize.html?section=color  - the Uniform Colors screen, where the
//                                   player picks their home and away
//                                   uniform out of PlayerColors.xml
//
// Only Uniform Color leads anywhere real. The other three are toasts for
// the same reason home.ts's are: an avatar is shown on a player banner and
// nothing draws one yet, Heroic Teams is team select (a challenge infers
// its civ from the board - see civ.ts), and TauntPacks.xml is a store
// listing for a consumable spent when submitting a turn. Their art and
// strings are all here; what they'd set has nowhere to land.
import { backHref, mustGetElement } from "./dom-ui.js";
import { loadStrings, lookupString } from "./strings.js";
import {
  colorChoices,
  loadPlayerColors,
  playerColor,
  setPlayerColorName,
  tintedMask,
  type PlayerColor,
} from "./player-colors.js";
import { PATHS } from "./config.js";

const ASSET_ROOT = "HeroAcademySteam/data/UI";
const SOUND_ROOT = "HeroAcademySteam/data/sound";

/** The two screens' backgrounds - see customize.html, which leaves #screen's own background unset for this. */
const BACKGROUND = {
  menu: `${ASSET_ROOT}/GiftShopScreen.jpg`,
  color: `${ASSET_ROOT}/Avatar-ColorSelector-hd.jpg`,
};

/**
 * The frame-and-fill pair a swatch is drawn from. Only the fill is loaded
 * here: the frame is a plain CSS background in customize.html, while the
 * fill has to go through tintedMask() per color, exactly like a unit's
 * costume - it is the same `_Color` convention, on a UI asset rather than
 * a character one.
 *
 * Named -hd outright rather than going through puppet-loader's loadTexture
 * probe, the same way every other asset on this page is named in the CSS.
 * That also keeps the whole puppet/animation stack (and the import map it
 * needs for `@heroacademy/assets`) out of a menu page that wants one PNG.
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
 * The avatar shown on the card cut into the left strip. AvatarPacks.xml's
 * Council Basic Pack is the one marked `<AlwaysUnlocked/>`, and Knight_v0
 * is its first entry - so this is the game's own default portrait, not a
 * pick invented here. There is no avatar selection yet (see the note at
 * the top), so it never changes.
 */
const DEFAULT_AVATAR = `${ASSET_ROOT}/Avatars/Knight_v0.jpg`;

/** Which section this page is showing, or null for the menu. */
export function activeSectionId(): string | null {
  return new URLSearchParams(location.search).get("section");
}

let toastTimer: ReturnType<typeof setTimeout> | undefined;

function showToast(message: string): void {
  const toast = mustGetElement("toast");
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 2200);
}

const selectSound = new Audio(`${SOUND_ROOT}/UI_Front_End_Select.mp3`);

function playSelectSound(): void {
  selectSound.currentTime = 0;
  // Autoplay can be blocked until the first gesture; a click is one, so
  // this normally plays - and a rejection is not worth interrupting a
  // menu tap over.
  selectSound.play().catch(() => {});
}

function setBackground(url: string): void {
  mustGetElement("screen").style.backgroundImage = `url("${url}")`;
}

function show(id: string): HTMLElement {
  const el = mustGetElement(id);
  el.hidden = false;
  return el;
}

// --- level 1: the section menu -------------------------------------------

/**
 * The four rows, labelled with the game's own strings. `href` is null for
 * the three that aren't built - they toast instead of navigating, the same
 * way home.ts's Play/Training do.
 */
const SECTIONS: { key: string; href: string | null; toast: string }[] = [
  {
    key: "Heroic Teams",
    href: null,
    toast: "Heroic Teams isn't built yet - challenges pick their own team.",
  },
  {
    key: "Avatars",
    href: null,
    toast:
      "Avatars aren't built yet - there's no player banner to show one on.",
  },
  { key: "Uniform Color", href: "customize.html?section=color", toast: "" },
  { key: "Taunts", href: null, toast: "Taunts aren't built yet." },
];

function showSectionMenu(): void {
  setBackground(BACKGROUND.menu);
  mustGetElement("topbar-title").textContent = lookupString("Customize");
  const list = show("sections");

  for (const section of SECTIONS) {
    const button = document.createElement("button");
    button.className = "section-button";
    button.textContent = lookupString(section.key);
    button.addEventListener("click", () => {
      playSelectSound();
      if (section.href) window.location.href = section.href;
      else showToast(section.toast);
    });
    list.append(button);
  }

  mustGetElement("btn-help").addEventListener("click", () => {
    showToast("Uniform Color sets what your units wear on the board.");
  });
}

// --- level 2: Uniform Colors ---------------------------------------------

/**
 * One swatch: the tinted chip, the socket under it, and the click that
 * makes it this side's pick. `onPick` re-renders the whole row rather than
 * toggling two sockets, which keeps "exactly one is lit" a property of the
 * render instead of something two handlers have to agree on.
 */
function addSwatch(
  group: HTMLElement,
  fill: HTMLImageElement,
  color: PlayerColor,
  selected: boolean,
  onPick: () => void,
): void {
  const template = mustGetElement("swatch-template") as HTMLTemplateElement;
  const swatch = template.content.firstElementChild!.cloneNode(
    true,
  ) as HTMLElement;

  swatch.setAttribute("aria-checked", String(selected));
  swatch.setAttribute("aria-label", color.name);
  swatch.title = color.name;

  const tinted = tintedMask(fill, color);
  if (tinted) swatch.querySelector(".chip")!.append(tinted);

  swatch.addEventListener("click", () => {
    playSelectSound();
    onPick();
  });
  group.append(swatch);
}

/**
 * One side's row of five. The first color is free and sits on its own; the
 * other four are grouped inside the ColorBox panel, which is the original's
 * own split between the default uniform and the HA_UNIFORM_COLORS unlock
 * (see PlayerColors.xml's SKU). Everything is pickable here - there is no
 * store - so the box is a grouping, not a lock.
 */
function renderRow(
  player: number,
  label: string,
  fill: HTMLImageElement,
): void {
  const row = document.querySelector<HTMLElement>(
    `.color-row[data-row="${player}"]`,
  )!;
  row.querySelector("[data-row-label]")!.textContent = label;
  for (const group of row.querySelectorAll(".swatch-group")) group.remove();

  const palette = colorChoices(player);
  const current = playerColor(player);

  const free = document.createElement("div");
  free.className = "swatch-group";
  const boxed = document.createElement("div");
  boxed.className = "swatch-group boxed";
  boxed.setAttribute("role", "radiogroup");
  row.append(free, boxed);

  palette.forEach((color, i) => {
    addSwatch(
      i === 0 ? free : boxed,
      fill,
      color,
      color.name === current?.name,
      () => {
        setPlayerColorName(player, color.name);
        renderRow(player, label, fill);
      },
    );
  });
}

async function showColorPicker(): Promise<void> {
  setBackground(BACKGROUND.color);
  mustGetElement("topbar-title").textContent = "Uniform Colors";

  const card = show("avatar-card");
  card.querySelector("[data-avatar]")!.setAttribute("src", DEFAULT_AVATAR);
  card.querySelector("[data-avatar-caption]")!.textContent = "Current Avatar";

  show("color-panel");
  mustGetElement("panel-title").textContent = lookupString("Custom Color");
  mustGetElement("panel-blurb").textContent = lookupString(
    "Unlock the ability to customize your team's uniforms with any of the home and away colors.",
  );

  // The swatch fill is the one asset this screen cannot draw with CSS - it
  // has to be tinted per color. A miss here is a real missing asset, so it
  // surfaces rather than being papered over with a flat rectangle.
  const fill = await loadImage(SWATCH_FILL);
  if (!fill) throw new Error(`swatch art not found: ${SWATCH_FILL}`);

  renderRow(0, lookupString("Home Color"), fill);
  renderRow(1, lookupString("Away Color"), fill);

  mustGetElement("btn-help").addEventListener("click", () => {
    showToast("Pick a color for each side; your units wear it on the board.");
  });
}

/**
 * Wires up customize.html. Split out from module scope (and called once,
 * below) so tests can drive it against different DOM / storage / URL
 * states - same reason challenges.ts splits its own init out.
 */
export async function initCustomizeMenu(): Promise<void> {
  await Promise.all([
    loadStrings(PATHS.strings),
    loadPlayerColors(PATHS.playerColors),
  ]);

  const section = activeSectionId();
  mustGetElement("btn-back").addEventListener("click", () => {
    playSelectSound();
    // Out of a section back to the menu, out of the menu back to wherever
    // the page says it came from (<body data-back>, see dom-ui.ts).
    window.location.href = section ? "customize.html" : backHref();
  });

  // An unknown ?section= (a stale bookmark, a typo) falls back to the menu
  // rather than rendering an empty screen with no way out - same as
  // challenges.ts's unknown ?pack=.
  if (section === "color") await showColorPicker();
  else showSectionMenu();
}

initCustomizeMenu().catch((error) => {
  console.error(error);
  showToast(`Failed to load the customize screen: ${error.message}`);
});
