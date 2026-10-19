// The welcome/login screen reached from the home screen's Play button. Its
// layout follows UserLoginGetEmailViewController.nib and uses the page art
// the original game shipped (the styling and template live in index.html).
import type { Screen } from "./screen-stack.js";
import { toaster } from "./toast.js";

const SOUNDS = {
  back: "sound/UI_Front_End_Back_Option.mp3",
  press: "sound/Generic_Push_Button.mp3",
};

/** What the welcome screen can ask the app's navigation stack to do. */
export interface LoginActions {
  back(): void;
}

/**
 * Builds the first account screen from index.html's #login-template. An
 * account service does not exist in this prototype yet, so a valid email
 * gives an honest in-app status instead of pretending it has signed in.
 */
export function createLoginScreen(
  template: HTMLTemplateElement,
  actions: LoginActions,
  pressSound: (name: string) => void,
): Screen {
  const element = template.content.firstElementChild!.cloneNode(
    true,
  ) as HTMLElement;
  const find = <T extends HTMLElement>(selector: string) =>
    element.querySelector<T>(selector)!;
  const toast = toaster(find(".toast"));
  const email = find<HTMLInputElement>(".login-email");

  find(".btn-back").addEventListener("click", () => {
    pressSound(SOUNDS.back);
    actions.back();
  });
  find(".btn-help").addEventListener("click", () => {
    pressSound(SOUNDS.press);
    toast.show("Enter your email to create or connect your Hero Academy account.");
  });
  find<HTMLFormElement>(".login-form").addEventListener("submit", (event) => {
    event.preventDefault();
    pressSound(SOUNDS.press);
    if (!email.checkValidity()) {
      email.focus();
      toast.show("Enter a valid Hero Academy email.");
      return;
    }
    toast.show("Online account sign-in isn't connected yet.");
  });

  return { element, dispose: () => toast.dispose() };
}
