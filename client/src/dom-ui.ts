import type { PuzzleUI } from "./puzzle-engine.js";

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
  dialogText: HTMLElement;
  dialogOkButton: HTMLButtonElement;

  constructor() {
    this.overlay = mustGetElement("dialog-overlay");
    this.dialogText = mustGetElement("dialog-text");
    this.dialogOkButton = mustGetElement("dialog-ok") as HTMLButtonElement;
  }

  showDialog(text: string, onClose: () => void): void {
    this.dialogText.textContent = text;
    this.overlay.classList.add("visible");
    this.dialogOkButton.onclick = () => {
      this.overlay.classList.remove("visible");
      onClose();
    };
  }

  hideDialogs(): void {
    this.overlay.classList.remove("visible");
  }

  /**
   * A play-by-play line ("Knight moves to (3,4). AP: 2"). This is a
   * developer's read on what the game just did, not something the player
   * is meant to see, so it goes to the console rather than on screen.
   */
  log(message: string): void {
    console.log(message);
  }

  showArrow(attrs: Record<string, string>): void {
    this.log(`(hint: check ${attrs.uiElement ?? "the board"})`);
  }

  hideArrow(): void {}
}
