import type { DialogOptions, PuzzleUI } from "./puzzle-engine.js";

/**
 * An element this page must have for the app to work at all (the board
 * canvas, the dialog box). Throws instead of leaving `null`s scattered
 * everywhere a DOM lookup could theoretically fail.
 */
export function mustGetElement(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (el === null) throw new Error(`this page is missing #${id}`);
  return el;
}

/**
 * Where this page's back button goes, from `<body data-back="...">`. The
 * board draws its own back button (see render.ts) rather than the page
 * putting a link above it, so each page that shows a board says in its own
 * markup where leaving it lands - challenge.html back to the challenge
 * menu, the dev rigs back to the home screen. A page that forgets the
 * attribute still goes somewhere rather than becoming the dead end
 * README.md warns about: on a phone's home screen there is no browser
 * chrome to go back with.
 */
export function backHref(): string {
  return document.body.dataset.back ?? "challenges.html";
}

/**
 * The DOM-backed implementation of {@link PuzzleUI}.
 *
 * The only interface this owns is the dialog box - everything the player
 * reads during a game (action points, health, whose tiles are whose) is
 * drawn on the board itself by render.ts, so there is no HUD here. The
 * AP/KO readout and the log pane that used to sit around the board were
 * scaffolding from before the board drew any of that, and are gone.
 */
export class DomUI implements PuzzleUI {
  overlay: HTMLElement;
  dialogBox: HTMLElement;
  dialogText: HTMLElement;

  constructor() {
    this.overlay = mustGetElement("dialog-overlay");
    this.dialogBox = mustGetElement("dialog-box");
    this.dialogText = mustGetElement("dialog-text");
  }

  /**
   * Shows one of the puzzle script's notes over the board - see
   * DialogOptions for the two shapes the shipped puzzles use. The board
   * underneath is never dimmed and never blocked: these are coaching
   * notes on a live game (the "out of action points" one exists precisely
   * to get the player to press a button on the board behind it), so only
   * a note that says it can be tapped away takes pointer events at all.
   */
  showDialog(text: string, options: DialogOptions, onClose: () => void): void {
    this.dialogText.textContent = text;
    this.overlay.classList.toggle("top", options.vAlign === "Top");
    // The script names its own bubble art; anything it doesn't name gets
    // the page's default (see challenge.html). An unrecognised name would
    // leave the note unreadable, so the class is set from the file's own
    // stem and the stylesheet decides what it knows - a bubble it doesn't
    // have simply stays the default rather than becoming a blank box.
    this.dialogBox.className = bubbleClass(options.background);
    this.overlay.classList.toggle("tappable", options.tapToClose);
    this.overlay.classList.add("visible");
    this.overlay.onclick = options.tapToClose
      ? () => {
          this.hideDialogs();
          onClose();
        }
      : null;
  }

  hideDialogs(): void {
    this.overlay.classList.remove("visible");
    this.overlay.onclick = null;
  }

  /**
   * A play-by-play line ("Knight moves to (3,4). AP: 2"). This is a
   * developer's read on what the game just did, not something the player
   * is meant to see, so it goes to the console rather than on screen.
   */
  log(message: string): void {
    console.log(message);
  }
}

/**
 * The class for a `<showDialog background="...">`'s bubble art, from the
 * art's own filename ("TutorialBubble02.png" -> "bubble-TutorialBubble02",
 * which challenge.html styles). A dialog that names no background keeps
 * the page's default bubble.
 */
function bubbleClass(background: string | null): string {
  if (!background) return "";
  return `bubble-${background.replace(/\.[^.]*$/, "")}`;
}
