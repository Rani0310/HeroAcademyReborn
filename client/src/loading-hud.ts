// The iPad app's "Loading Game..." indicator (see re/README.md "iOS board
// loading"): Robot's reworked MBProgressHUD - a parchment box with iOS's
// large white spinner and the label in it, over a dimmed screen, fading in
// and out. index.html's #loading-hud is its markup and styling; this puts it
// up while a board loads and fits its label.
import { lookupString } from "./strings.js";

/**
 * The label's font size, in design pixels: Blambot at 40, the font
 * -[itacticsAppDelegate initGameComplete] gives every indicator
 * (`fontForHeightWithName:height:` 40, which comes out at exactly 40pt for
 * this font's metrics). index.html sizes the label box to it.
 */
const LABEL_SIZE = 40;

/** The font the label is measured in, once it's loaded - index.html's @font-face for Blambot. */
const LABEL_FONT = `${LABEL_SIZE}px "Blambot Heavy"`;

export interface LoadingHud {
  /**
   * Shows the indicator until `work` settles, and hands back what it
   * settled with. `label` is its text's key in the string table: "Loading
   * Game..." for a board, or another screen's own (Create Game's
   * "Validating Nickname...").
   */
  during<T>(work: Promise<T>, label?: string): Promise<T>;
}

/**
 * Drives the indicator in `element` (index.html's #loading-hud). It's up
 * from the moment `during` is called - the app sets no grace time - and
 * starts to fade the moment the work is done, with no minimum time up
 * either (both 0 in `-[MBProgressHUD initWithFrame:]`). While it's up it
 * takes every tap, so nothing underneath can be pressed.
 */
export function loadingHud(element: HTMLElement): LoadingHud {
  const label = element.querySelector<HTMLElement>(".loading-label")!;
  const text = label.querySelector<HTMLElement>(".loading-text")!;

  /**
   * The HUD's `layoutSubviews` caps the label at 217 wide and turns on
   * `adjustsFontSizeToFitWidth`, so text too long for that shrinks until
   * it fits, on the same baseline (index.html's .loading-label is that
   * 217-wide box). Measured at full size, once the font is in - measuring
   * in a stand-in font would fit the wrong width.
   */
  const fit = () => {
    text.style.removeProperty("--label-size");
    const scale =
      label.getBoundingClientRect().width / text.getBoundingClientRect().width;
    if (scale < 1) {
      text.style.setProperty("--label-size", String(LABEL_SIZE * scale));
    }
  };

  return {
    async during(work, label = "Loading Game...") {
      // The indicator's text goes through the string table, as the game's
      // does (0x27ffe8).
      text.textContent = lookupString(label);
      element.classList.add("visible");
      void document.fonts.load(LABEL_FONT).then(fit);
      try {
        return await work;
      } finally {
        element.classList.remove("visible");
      }
    },
  };
}
