// The welcome/login screen reached from the home screen's Play button. Its
// layout follows UserLoginGetEmailViewController.nib and uses the page art
// the original game shipped (the styling and template live in index.html).
// Unlike the original, the password and nickname aren't asked for here:
// Connect! hands the email to the sign-in server's own pages (account.ts).
import type { Player, SignInResult } from "./account.js";
import type { Screen } from "./screen-stack.js";
import { toaster } from "./toast.js";

const SOUNDS = {
  back: "sound/UI_Front_End_Back_Option.mp3",
  press: "sound/Generic_Push_Button.mp3",
};

/** What the welcome screen can ask the rest of the app to do. */
export interface LoginActions {
  back(): void;
  /** Signs in from `email` (account.ts's signIn). */
  signIn(email: string): Promise<SignInResult>;
  /** Once they're signed in: on to their games, as the original does. */
  signedIn(player: Player): void;
}

/** What the player is told when a sign-in didn't work out. */
export function signInFailedMessage(
  reason: Extract<SignInResult, { ok: false }>["reason"],
): string {
  switch (reason) {
    case "blocked":
      return "Your browser blocked the sign-in window. Allow pop-ups for this site, then press Connect! again.";
    case "cancelled":
      return "Sign-in cancelled.";
    case "unreachable":
      return "Can't reach the Hero Academy servers right now. You can still play offline.";
    case "failed":
      return "Signing in didn't work. Please try again.";
  }
}

/** Builds the first account screen from index.html's #login-template. */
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
  const form = find<HTMLFormElement>(".login-form");
  const email = find<HTMLInputElement>(".login-email");
  const connect = form.querySelector<HTMLButtonElement>(
    'button[type="submit"]',
  )!;

  find(".btn-back").addEventListener("click", () => {
    pressSound(SOUNDS.back);
    actions.back();
  });
  find(".btn-help").addEventListener("click", () => {
    pressSound(SOUNDS.press);
    toast.show(
      "Enter your email to create or connect your Hero Academy account.",
    );
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    // One sign-in at a time: Connect! is off until this one finishes.
    if (connect.disabled) return;
    pressSound(SOUNDS.press);
    if (!email.checkValidity()) {
      email.focus();
      toast.show("Enter a valid Hero Academy email.");
      return;
    }
    connect.disabled = true;
    // Started inside the press, so the browser lets it open its window.
    // (An email field trims its own value, so there are no spaces to strip.)
    void actions.signIn(email.value).then((result) => {
      connect.disabled = false;
      if (result.ok) actions.signedIn(result.player);
      else toast.show(signInFailedMessage(result.reason));
    });
  });

  return { element, dispose: () => toast.dispose() };
}
