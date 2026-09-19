import type { GameState } from "@heroacademy/rules";
import type { PuzzleUI } from "./puzzle-engine.js";

/**
 * An element this page must have for the app to work at all (defined in
 * index.html). Throws instead of leaving `null`s scattered everywhere a
 * DOM lookup could theoretically fail.
 */
export function mustGetElement(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (el === null) throw new Error(`index.html is missing #${id}`);
  return el;
}

/** The DOM-backed implementation of {@link PuzzleUI}, plus HUD syncing main.ts needs. */
export class DomUI implements PuzzleUI {
  hudAp: HTMLElement;
  hudKo: HTMLElement;
  hudStatus: HTMLElement;
  logEl: HTMLElement;
  overlay: HTMLElement;
  dialogText: HTMLElement;
  dialogOkButton: HTMLButtonElement;
  undoButton: HTMLButtonElement;

  constructor() {
    this.hudAp = mustGetElement("hud-ap");
    this.hudKo = mustGetElement("hud-ko");
    this.hudStatus = mustGetElement("hud-status");
    this.logEl = mustGetElement("log");
    this.overlay = mustGetElement("dialog-overlay");
    this.dialogText = mustGetElement("dialog-text");
    this.dialogOkButton = mustGetElement("dialog-ok") as HTMLButtonElement;
    this.undoButton = mustGetElement("btn-undo") as HTMLButtonElement;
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

  log(message: string): void {
    const line = document.createElement("div");
    line.textContent = message;
    this.logEl.appendChild(line);
    this.logEl.scrollTop = this.logEl.scrollHeight;
  }

  showArrow(attrs: Record<string, string>): void {
    this.log(`(hint: check ${attrs.uiElement ?? "the board"})`);
  }

  hideArrow(): void {}

  syncHud(game: GameState, canUndo: boolean): void {
    this.hudAp.textContent = `AP: ${game.ap}`;
    this.hudKo.textContent = `KOs: ${game.koCount}`;
    this.hudStatus.textContent = game.gameOver
      ? game.gameOver.toUpperCase()
      : "";
    this.undoButton.disabled = !canUndo;
  }
}
