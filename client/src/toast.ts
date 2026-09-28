/** How long a toast stays up. */
export const TOAST_MS = 2200;

/**
 * Shows short messages in `element` (a screen's `.toast`): each replaces the
 * last, fading out after TOAST_MS. `dispose` cancels a pending fade, for a
 * screen leaving the page.
 */
export function toaster(element: HTMLElement): {
  show(message: string): void;
  dispose(): void;
} {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return {
    show(message) {
      element.textContent = message;
      element.classList.add("visible");
      clearTimeout(timer);
      timer = setTimeout(() => element.classList.remove("visible"), TOAST_MS);
    },
    dispose() {
      clearTimeout(timer);
    },
  };
}
