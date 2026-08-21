// @ts-check

/** @typedef {import('./puzzle-engine.js').PuzzleUI} PuzzleUI */
/** @typedef {import('./model.js').GameState} GameState */

/**
 * An element this page must have for the app to work at all (defined in
 * index.html). Throws instead of leaving `null`s scattered everywhere a
 * DOM lookup could theoretically fail.
 * @param {string} id @returns {HTMLElement}
 */
export function mustGetElement(id) {
  const el = document.getElementById(id);
  if (el === null) throw new Error(`index.html is missing #${id}`);
  return el;
}

/** The DOM-backed implementation of {@link PuzzleUI}, plus HUD syncing main.js needs. */
export class DomUI {
  constructor() {
    this.hudAp = mustGetElement("hud-ap");
    this.hudKo = mustGetElement("hud-ko");
    this.hudStatus = mustGetElement("hud-status");
    this.logEl = mustGetElement("log");
    this.overlay = mustGetElement("dialog-overlay");
    this.dialogText = mustGetElement("dialog-text");
    this.dialogOkButton = /** @type {HTMLButtonElement} */ (mustGetElement("dialog-ok"));
    this.undoButton = /** @type {HTMLButtonElement} */ (mustGetElement("btn-undo"));
  }

  /** @param {string} text @param {() => void} onClose */
  showDialog(text, onClose) {
    this.dialogText.textContent = text;
    this.overlay.classList.add("visible");
    this.dialogOkButton.onclick = () => {
      this.overlay.classList.remove("visible");
      onClose();
    };
  }

  hideDialogs() {
    this.overlay.classList.remove("visible");
  }

  /** @param {string} message */
  log(message) {
    const line = document.createElement("div");
    line.textContent = message;
    this.logEl.appendChild(line);
    this.logEl.scrollTop = this.logEl.scrollHeight;
  }

  /** @param {Object<string, string>} attrs */
  showArrow(attrs) {
    this.log(`(hint: check ${attrs.uiElement ?? "the board"})`);
  }

  hideArrow() {}

  /** @param {GameState} state @param {boolean} canUndo */
  syncHud(state, canUndo) {
    this.hudAp.textContent = `AP: ${state.ap}`;
    this.hudKo.textContent = `KOs: ${state.koCount}`;
    this.hudStatus.textContent = state.gameOver ? state.gameOver.toUpperCase() : "";
    this.undoButton.disabled = !canUndo;
  }
}
