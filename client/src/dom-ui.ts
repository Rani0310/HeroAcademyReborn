import type { DialogOptions, PuzzleUI } from "./puzzle-engine.js";
import type { EndingChoice } from "./ending.js";
import { routeUrl } from "./routes.js";

/**
 * An element this page must have for the app to work at all (the board
 * canvas, the dialog box), looked up inside `root` - the whole page, or
 * one screen of the app. Throws instead of leaving `null`s scattered
 * everywhere a DOM lookup could theoretically fail.
 */
export function mustGetElement(
  id: string,
  root: ParentNode = document,
): HTMLElement {
  const el = root.querySelector<HTMLElement>(`#${id}`);
  if (el === null) throw new Error(`this page is missing #${id}`);
  return el;
}

/**
 * Where this page's back button goes, from `<body data-back="...">`. The
 * board draws its own back button (see render.ts) rather than the page
 * putting a link above it, so each page that shows a board says in its own
 * markup where leaving it lands - the dev rigs back to the home screen
 * (the app's own board screen goes back through its stack instead - see
 * board-screen.ts). A page that forgets the
 * attribute still goes somewhere rather than becoming the dead end
 * README.md warns about: on a phone's home screen there is no browser
 * chrome to go back with.
 */
export function backHref(): string {
  return (
    document.body.dataset.back ?? routeUrl({ screen: "challenges", pack: null })
  );
}

/** Submit's confirmation, as the board asks for it - see DomUI's showSubmitConfirm. */
export interface SubmitConfirm {
  message: string;
  submitLabel: string;
  cancelLabel: string;
  submit(): void;
  cancel(): void;
}

/** The confirmation's message at full size, in -hd pixels: 36 points (0x1726be). */
export const SUBMIT_MESSAGE_SIZE = 72;
/** The smallest it shrinks to: 16 points (0x1726b6). */
export const SUBMIT_MESSAGE_MIN_SIZE = 32;
const SUBMIT_MESSAGE_FONT = `${SUBMIT_MESSAGE_SIZE}px "Blambot Heavy"`;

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
  /** The row of buttons a finished challenge offers - see showEndingChoices. */
  endingChoices: HTMLElement;
  readonly #root: ParentNode;

  /**
   * @param root what the board's interface is in: the app's board screen,
   * or the whole page on a dev rig
   */
  constructor(root: ParentNode = document) {
    this.#root = root;
    this.overlay = mustGetElement("dialog-overlay", root);
    this.dialogBox = mustGetElement("dialog-box", root);
    this.dialogText = mustGetElement("dialog-text", root);
    this.endingChoices = mustGetElement("ending-choices", root);
  }

  /**
   * Shows the end-of-challenge card: one button per choice (see
   * ending.ts), in order, over the celebration - each classed by its
   * `size`, which index.html's #ending-choices places and dresses.
   * Pressing one runs its `choose` - where it goes, and the sound on the
   * way, are the caller's business (see bootstrap.ts).
   *
   * The buttons are built from a `<template>` rather than being written
   * out in the page, because how many there are depends on the challenge:
   * the last one in a division has nowhere to go next.
   */
  showEndingChoices(choices: EndingChoice[]): void {
    const template = mustGetElement(
      "ending-choice-template",
      this.#root,
    ) as HTMLTemplateElement;
    this.endingChoices.replaceChildren();
    for (const choice of choices) {
      const button = template.content.firstElementChild!.cloneNode(
        true,
      ) as HTMLButtonElement;
      button.textContent = choice.label;
      button.classList.add(choice.size);
      button.addEventListener("click", () => choice.choose());
      this.endingChoices.append(button);
    }
    this.endingChoices.classList.add("visible");
  }

  /** Takes the end-of-challenge card away - an undo puts the game back in play. */
  hideEndingChoices(): void {
    this.endingChoices.classList.remove("visible");
    this.endingChoices.replaceChildren();
  }

  /**
   * Shows Submit's confirmation (index.html's #submit-confirm, which only
   * an online game's board has): `message` in red over Submit Turn and
   * Cancel, each running its own. The message - the unspent-AP warning,
   * or why the last try failed - shrinks to fit its box as the original's
   * label does, from 36 points down to 16, measured once the font is in.
   */
  showSubmitConfirm(confirm: SubmitConfirm): void {
    const box = mustGetElement("submit-confirm", this.#root);
    const find = (selector: string) =>
      box.querySelector<HTMLElement>(selector)!;
    const label = find(".submit-confirm-message");
    const text = find(".submit-confirm-text");
    text.textContent = confirm.message;
    const submit = find(".submit-confirm-submit");
    submit.textContent = confirm.submitLabel;
    submit.onclick = () => confirm.submit();
    const cancel = find(".submit-confirm-cancel");
    cancel.textContent = confirm.cancelLabel;
    cancel.onclick = () => confirm.cancel();
    box.classList.add("visible");
    text.style.removeProperty("--message-size");
    void document.fonts.load(SUBMIT_MESSAGE_FONT).then(() => {
      const scale =
        label.getBoundingClientRect().width /
        text.getBoundingClientRect().width;
      if (scale < 1) {
        text.style.setProperty(
          "--message-size",
          String(
            Math.max(SUBMIT_MESSAGE_SIZE * scale, SUBMIT_MESSAGE_MIN_SIZE),
          ),
        );
      }
    });
  }

  /** Takes Submit's confirmation away. */
  hideSubmitConfirm(): void {
    mustGetElement("submit-confirm", this.#root).classList.remove("visible");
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
    // the page's default (see index.html). An unrecognised name would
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
 * which index.html styles). A dialog that names no background keeps
 * the page's default bubble.
 */
function bubbleClass(background: string | null): string {
  if (!background) return "";
  return `bubble-${background.replace(/\.[^.]*$/, "")}`;
}
